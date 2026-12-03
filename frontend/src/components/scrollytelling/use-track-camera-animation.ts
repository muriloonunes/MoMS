import {useMemo} from "react";
import {ImageSourcePropType} from "react-native";
import {Easing, SharedValue, useAnimatedStyle, useDerivedValue, withTiming} from "react-native-reanimated";
import {PageLayoutMetric} from "./types";
import {hasValidImage} from "./utils";

export interface TrackKeyframePose {
    pageIndex: number;
    image?: ImageSourcePropType | { uri: string };
    imageFit: "contain" | "cover";
    scale: number;
    focusX: number;
    focusY: number;
}

/**
 * Representa um segmento contínuo de keyframes consecutivos que exibem exatamente a mesma imagem
 * com o mesmo modo de ajuste (`imageFit`).
 * Evita que dois passos seguidos com a mesma imagem façam fade-out/fade-in entre si.
 */
export interface ContiguousImageSegment {
    image: ImageSourcePropType | { uri: string };
    imageFit: "contain" | "cover";
    startIndex: number;
    endIndex: number;
}

export interface UseTrackCameraAnimationParams {
    keyframes: TrackKeyframePose[];
    pageHeight: number;
    /** Posições e alturas reais medidas dos slides no ScrollView (suporta slides maiores que `pageHeight`). */
    pageLayouts?: PageLayoutMetric[];
    scrollY: SharedValue<number>;
    /** Largura de referência da área da imagem (viewport inteira ou largura da moldura split). */
    refWidth: number;
    /** Altura de referência da área da imagem (viewport inteira ou altura da moldura split). */
    refHeight: number;
    /** Duração da transição de câmera em milissegundos. */
    durationMs?: number;
    /** Deslocamento vertical extra quando a câmera está em repouso (usado no full-image mobile). */
    restYOffsetWhenUnzoomed?: number;
}

/**
 * Hook compartilhado entre [`FullImageTrackLayer`](./full-image-track-layer.tsx) e [`SplitTrackLayer`](./split-track-layer.tsx)
 * que encapsula toda a matemática de animação e sincronia de scroll de uma trilha de imagens:
 *
 * 1. **Agrupamento de imagens contíguas (`imageSegments`)**:
 *    Mescla keyframes consecutivos que possuem exatamente a mesma imagem e `imageFit` em um único segmento `[startIndex, endIndex]`.
 *    Assim, passos seguidos com a mesma figura não sofrem transição de opacidade entre si — o crossfade só ocorre
 *    quando um passo troca de imagem ou de modo de ajuste (`contain`/`cover`).
 * 2. **Pinning do contêiner (`containerSlideStyle`)**:
 *    Usa `firstStartY` e `lastEndScrollY` (baseados nas alturas reais medidas em `pageLayouts`) para fazer a camada
 *    entrar por baixo antes do primeiro passo, permanecer fixa (`translateY = 0`) mesmo enquanto textos longos rolam
 *    no último passo, e sair pelo topo em sincronia exata com o final do último slide da trilha.
 * 3. **Índice ativo com antecipação (`activeKeyframeIndex`)**:
 *    Determina qual keyframe de câmera está ativo disparando a transição 40% de página antes (`pageHeight * 0.4`).
 * 4. **Interpolação de câmera (`animatedImageStyle`)**:
 *    Calcula e anima com `withTiming` o zoom (`scale`) e o deslocamento (`translateX`, `translateY`) a partir
 *    de `focusX` e `focusY` normalizados (-0.5 a 0.5).
 */
export function useTrackCameraAnimation({
                                            keyframes,
                                            pageHeight,
                                            pageLayouts,
                                            scrollY,
                                            refWidth,
                                            refHeight,
                                            durationMs = 700,
                                            restYOffsetWhenUnzoomed = 0,
                                        }: UseTrackCameraAnimationParams) {
    const firstPage = keyframes[0].pageIndex;
    const lastPage = keyframes[keyframes.length - 1].pageIndex;

    const firstLayout = pageLayouts?.[firstPage];
    const lastLayout = pageLayouts?.[lastPage];

    const firstStartY = firstLayout ? firstLayout.y : firstPage * pageHeight;
    const lastEndScrollY = lastLayout
        ? Math.max(lastLayout.y, lastLayout.y + lastLayout.height - pageHeight)
        : lastPage * pageHeight;

    const scrollInputRange = useMemo(
        () => keyframes.map((kf) => pageLayouts?.[kf.pageIndex]?.y ?? kf.pageIndex * pageHeight),
        [keyframes, pageLayouts, pageHeight]
    );
    const scaleOutputRange = useMemo(
        () => keyframes.map((kf) => kf.scale),
        [keyframes]
    );
    const focusXOutputRange = useMemo(
        () => keyframes.map((kf) => kf.focusX),
        [keyframes]
    );
    const focusYOutputRange = useMemo(
        () => keyframes.map((kf) => kf.focusY),
        [keyframes]
    );

    const imageSegments = useMemo<ContiguousImageSegment[]>(() => {
        const segments: ContiguousImageSegment[] = [];

        keyframes.forEach((kf, idx) => {
            if (!hasValidImage(kf.image)) return;
            const prevSegment = segments[segments.length - 1];
            if (
                prevSegment &&
                prevSegment.endIndex === idx - 1 &&
                prevSegment.imageFit === kf.imageFit &&
                JSON.stringify(prevSegment.image) === JSON.stringify(kf.image)
            ) {
                prevSegment.endIndex = idx;
            } else {
                segments.push({
                    image: kf.image!,
                    imageFit: kf.imageFit,
                    startIndex: idx,
                    endIndex: idx,
                });
            }
        });

        return segments;
    }, [keyframes]);

    const hasDistinctImages = imageSegments.length > 1;

    // Controla a entrada por baixo, permanência fixa durante os passos da trilha e saída pelo topo
    const containerSlideStyle = useAnimatedStyle(() => {
        const enterFromBottom = firstStartY - scrollY.value;
        const exitToTop = lastEndScrollY - scrollY.value;

        let containerY = 0;
        if (scrollY.value < firstStartY) {
            containerY = enterFromBottom;
        } else if (scrollY.value > lastEndScrollY) {
            containerY = exitToTop;
        }

        const isVisible =
            scrollY.value >= firstStartY - pageHeight &&
            scrollY.value <= lastEndScrollY + pageHeight;

        return {
            opacity: isVisible ? 1 : 0,
            transform: [{translateY: containerY}],
        };
    });

    // Determina qual keyframe de câmera está ativo com antecipação de 40% da altura da página
    const activeKeyframeIndex = useDerivedValue(() => {
        const triggerAnticipation = pageHeight * 0.4;
        let current = 0;

        for (let i = 0; i < scrollInputRange.length; i++) {
            if (scrollY.value >= scrollInputRange[i] - triggerAnticipation) {
                current = i;
            }
        }
        return current;
    });

    // Interpola zoom (scale) e deslocamento (pan X/Y) com transição suave
    const animatedImageStyle = useAnimatedStyle(() => {
        const idx = activeKeyframeIndex.value;
        const targetScale = scaleOutputRange[idx];
        const targetFocusX = focusXOutputRange[idx];
        const targetFocusY = focusYOutputRange[idx];

        const maxOffsetX = refWidth * (targetScale - 1) * 0.5;
        const maxOffsetY = refHeight * (targetScale - 1) * 0.5;
        const targetTranslateX = -targetFocusX * 2 * maxOffsetX;
        const restOffset = targetScale <= 1.05 ? restYOffsetWhenUnzoomed : 0;
        const targetTranslateY = -targetFocusY * 2 * maxOffsetY + restOffset;

        const timingConfig = {
            duration: durationMs,
            easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        };

        return {
            transform: [
                {translateX: withTiming(targetTranslateX, timingConfig)},
                {translateY: withTiming(targetTranslateY, timingConfig)},
                {scale: withTiming(targetScale, timingConfig)},
            ],
        };
    });

    return {
        hasDistinctImages,
        imageSegments,
        containerSlideStyle,
        activeKeyframeIndex,
        animatedImageStyle,
    };
}
