import React from "react";
import {ImageSourcePropType} from "react-native";
import {SafeImage} from "@/components/safe-image";
import Animated, {Easing, SharedValue, useAnimatedStyle, withTiming} from "react-native-reanimated";
import {sharedSlideStyles} from "./shared-styles";

/**
 * Renderiza uma imagem (ou grupo de keyframes consecutivos que compartilham exatamente a mesma imagem)
 * dentro de uma trilha com múltiplas imagens distintas.
 *
 * Lógica interna:
 * - Recebe `startIndex` e `endIndex` representando o intervalo contínuo de keyframes que exibem esta mesma imagem.
 * - Enquanto `activeIndex.value` estiver dentro do intervalo `[startIndex, endIndex]`, a opacidade permanece
 *   em `1` sem sofrer nenhuma transição de fade quando o usuário avança entre passos que usam a mesma figura
 *   (ex.: passos 2 -> 2.1 ou 2.2 -> 2.3).
 * - O crossfade de 380ms só ocorre quando o scroll entra ou sai desse intervalo para uma imagem diferente.
 */
export function TrackKeyframeImage({
                                       image,
                                       startIndex,
                                       endIndex,
                                       activeIndex,
                                       contentFit,
                                       style,
                                       alt,
                                       blurRadius,
                                       variant,
                                       onLoad,
                                   }: {
    image: ImageSourcePropType | { uri: string };
    startIndex: number;
    endIndex: number;
    activeIndex: SharedValue<number>;
    contentFit: "cover" | "contain";
    style: any;
    alt?: string;
    blurRadius?: number;
    variant?: "content" | "backdrop";
    onLoad?: (event: any) => void;
}) {
    const fadeStyle = useAnimatedStyle(() => {
        const current = activeIndex.value;
        const isCurrent = current >= startIndex && current <= endIndex;
        return {
            opacity: withTiming(isCurrent ? 1 : 0, {
                duration: 380,
                easing: Easing.bezier(0.25, 0.1, 0.25, 1),
            }),
        };
    });

    return (
        <Animated.View style={[sharedSlideStyles.fullBleedLayer, fadeStyle]}>
            <SafeImage
                source={image}
                style={style}
                contentFit={contentFit}
                alt={alt}
                blurRadius={blurRadius}
                variant={variant}
                onLoad={onLoad}
            />
        </Animated.View>
    );
}
