import React from "react";
import {StyleSheet, Text, View} from "react-native";
import {SafeImage} from "@/components/safe-image";
import Animated, {SharedValue} from "react-native-reanimated";
import {ImageIcon} from "lucide-react-native";
import Svg, {Defs, LinearGradient, Rect, Stop} from "react-native-svg";
import {Colors, Spacing, Typography} from "@/constants/theme";
import {FullImageTrack, PageLayoutMetric} from "./types";
import {TrackKeyframeImage} from "./track-keyframe-image";
import {sharedSlideStyles} from "./shared-styles";
import {useTrackCameraAnimation} from "./use-track-camera-animation";

/**
 * Camada de fundo para sequências de passos com `layout: "full-image"`.
 *
 * Lógica interna:
 * - Delega o controle de posicionamento fixo (pinning), detecção do keyframe ativo e cálculo de zoom/pan
 *   para o hook compartilhado [`useTrackCameraAnimation`](./use-track-camera-animation.ts).
 * - Aplica `imageFit` individualmente por segmento (`"cover"` por padrão no desktop e `"contain"` no mobile,
 *   ou o valor explícito definido no passo). Sempre que um segmento usa `"contain"` (no desktop ou no mobile),
 *   exibe um fundo ambientado e desfocado (`ambientBackdrop`) atrás das sobras.
 * - Renderiza um gradiente linear em SVG (`storyGradientScrim`) nos 60% inferiores da tela para garantir contraste ao texto branco de [`FullImageOverlaySlide`](./slides/full-image-overlay-slide.tsx)
 *   tanto na Web quanto no Android/iOS nativo.
 */
export function FullImageTrackLayer({
                                        track,
                                        pageHeight,
                                        pageLayouts,
                                        stageWidth,
                                        stageHeight,
                                        isDesktop,
                                        scrollY,
                                    }: {
    track: FullImageTrack;
    pageHeight: number;
    pageLayouts?: PageLayoutMetric[];
    stageWidth: number;
    stageHeight: number;
    isDesktop: boolean;
    scrollY: SharedValue<number>;
}) {
    const {
        hasDistinctImages,
        imageSegments,
        containerSlideStyle,
        activeKeyframeIndex,
        animatedImageStyle,
    } = useTrackCameraAnimation({
        keyframes: track.keyframes,
        pageHeight,
        pageLayouts,
        scrollY,
        refWidth: stageWidth,
        refHeight: isDesktop ? stageHeight : stageWidth * 0.65,
        durationMs: 750,
        restYOffsetWhenUnzoomed: !isDesktop ? -stageHeight * 0.06 : 0,
    });

    const hasValidSegments = imageSegments.length > 0;
    const firstKeyframe = track.keyframes[0];
    const containSegments = imageSegments.filter((seg) => seg.imageFit === "contain");
    const isSingleFullContainBackdrop =
        containSegments.length === 1 &&
        !hasDistinctImages;

    return (
        <Animated.View style={[styles.fullImageTrackContainer, containerSlideStyle]}>
            {containSegments.length > 0 && (
                <View style={styles.ambientBackdrop} pointerEvents="none">
                    {isSingleFullContainBackdrop ? (
                        <SafeImage
                            source={containSegments[0].image!}
                            style={sharedSlideStyles.fullBleedImage}
                            contentFit="cover"
                            blurRadius={45}
                            variant="backdrop"
                        />
                    ) : (
                        containSegments.map((segment) => (
                            <TrackKeyframeImage
                                key={`${track.id}-blur-${segment.startIndex}-${segment.endIndex}`}
                                image={segment.image}
                                startIndex={segment.startIndex}
                                endIndex={segment.endIndex}
                                activeIndex={activeKeyframeIndex}
                                contentFit="cover"
                                blurRadius={45}
                                variant="backdrop"
                                style={sharedSlideStyles.fullBleedImage}
                            />
                        ))
                    )}
                    <View style={styles.ambientDimmer}/>
                </View>
            )}

            <Animated.View style={[sharedSlideStyles.fullBleedLayer, animatedImageStyle]}>
                {hasValidSegments ? (
                    hasDistinctImages ? (
                        imageSegments.map((segment) => (
                            <TrackKeyframeImage
                                key={`${track.id}-seg-${segment.startIndex}-${segment.endIndex}`}
                                image={segment.image}
                                startIndex={segment.startIndex}
                                endIndex={segment.endIndex}
                                activeIndex={activeKeyframeIndex}
                                contentFit={segment.imageFit}
                                style={sharedSlideStyles.fullBleedImage}
                                alt={track.keyframes[segment.startIndex]?.alt}
                            />
                        ))
                    ) : (
                        <SafeImage
                            source={imageSegments[0].image!}
                            style={sharedSlideStyles.fullBleedImage}
                            contentFit={imageSegments[0].imageFit}
                            alt={track.alt}
                        />
                    )
                ) : (
                    <View style={styles.backdropPlaceholder}>
                        <ImageIcon size={48} color={Colors.borderStrong}/>
                        <Text style={styles.placeholderTitle}>
                            {track.title ?? "Imagem Histórica em Curadoria"}
                        </Text>
                        <Text style={styles.placeholderCoords}>
                            CÂMERA: ZOOM {firstKeyframe.scale.toFixed(1)}x • X {firstKeyframe.focusX} •
                            Y {firstKeyframe.focusY}
                        </Text>
                    </View>
                )}
            </Animated.View>

            <View style={styles.storyGradientScrim} pointerEvents="none">
                <Svg width="100%" height="100%" preserveAspectRatio="none">
                    <Defs>
                        <LinearGradient id={`scrim-${track.id}`} x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor="#0E0C0A" stopOpacity="0"/>
                            <Stop offset="0.45" stopColor="#0E0C0A" stopOpacity="0.65"/>
                            <Stop offset="1" stopColor="#0E0C0A" stopOpacity="0.94"/>
                        </LinearGradient>
                    </Defs>
                    <Rect x="0" y="0" width="100%" height="100%" fill={`url(#scrim-${track.id})`}/>
                </Svg>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    fullImageTrackContainer: {
        ...StyleSheet.absoluteFill,
        backgroundColor: Colors.bgPrimary,
        overflow: "hidden",
        borderTopWidth: 1,
        borderTopColor: Colors.borderSubtle,
    },
    ambientBackdrop: {
        ...StyleSheet.absoluteFill,
        opacity: 0.55,
    },
    ambientDimmer: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "rgba(20, 17, 15, 0.55)",
    },
    storyGradientScrim: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: "60%",
    },
    backdropPlaceholder: {
        flex: 1,
        backgroundColor: "#191512",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.sm,
        padding: Spacing.xl,
    },
    placeholderTitle: {
        ...Typography.h3,
        color: Colors.textMuted,
        textAlign: "center",
    },
    placeholderCoords: {
        ...Typography.coordinate,
        color: Colors.borderStrong,
    },
});
