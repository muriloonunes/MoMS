import React from "react";
import {StyleSheet, Text, View} from "react-native";
import {Info} from "lucide-react-native";
import {Colors, Radii, Spacing, Typography} from "@/constants/theme";
import {StoryStep} from "@/data/museum-section";
import {GlossarySelectHandler, RichGlossaryText} from "@/components/glossary-overlay";
import {useResponsive} from "@/hooks/use-responsive";
import {BrazilFlagIcon} from "../brazil-flag-icon";
import {sharedSlideStyles} from "../shared-styles";

/**
 * Slide transparente de sobreposição para passos com `layout: "full-image"`.
 *
 * Lógica interna:
 * - A imagem em si não é renderizada aqui, mas sim na camada fixa [`FullImageTrackLayer`](../full-image-track-layer.tsx) ao fundo.
 * - No topo esquerdo (`fullImageTopCredit`), exibe uma pílula translúcida com o crédito/título da obra.
 * - Na parte inferior (`fullImageBottomOverlay`), posiciona o texto narrativo diretamente sobre o gradiente escuro (scrim)
 *   da imagem, com sombra tipográfica para máxima legibilidade sem bloquear a fotografia com caixas opacas.
 * - Usa `minHeight: pageHeight` sem `ScrollView` aninhado e margem superior mínima (`marginTop`) para que textos longos
 *   comecem dentro do scrim inferior e cresçam naturalmente na rolagem principal sem cortes nem disputa de gestos,
 *   enquanto a imagem de fundo permanece fixa via `pageLayouts`.
 */
export function FullImageOverlaySlide({
                                          step,
                                          pageHeight,
                                          isDesktop,
                                          onOpenGlossary,
                                          onLeaveGlossary,
                                      }: {
    step: StoryStep;
    pageHeight: number;
    isDesktop: boolean;
    onOpenGlossary: GlossarySelectHandler;
    onLeaveGlossary: () => void;
}) {
    const {fluid} = useResponsive();

    return (
        <View
            style={[
                styles.fullImageSlideRoot,
                {minHeight: pageHeight},
                !isDesktop && styles.fullImageSlideRootMobile,
            ]}
        >
            <View style={[styles.fullImageTopCredit, !isDesktop && styles.fullImageTopCreditMobile]}>
                {(step.imageCaption || step.title) && (
                    <View style={styles.fullImageCreditRow}>
                        <Info size={14} color={Colors.textPrimary}/>
                        <Text style={styles.fullImageCreditText} numberOfLines={1}>
                            {step.imageCaption ?? step.title}
                        </Text>
                    </View>
                )}
            </View>

            <View
                style={[
                    styles.fullImageBottomOverlay,
                    {marginTop: pageHeight * (isDesktop ? 0.35 : 0.4)},
                    isDesktop
                        ? styles.fullImageBottomOverlayDesktop
                        : styles.fullImageBottomOverlayMobile,
                ]}
            >
                <View
                    style={[
                        styles.fullImageTextBackdrop,
                        step.isBrazil && sharedSlideStyles.brazilHighlightBorder,
                    ]}
                >
                    {(step.year || step.isBrazil) && (
                        <View style={sharedSlideStyles.metaBadgeRow}>
                            {step.year && <Text style={sharedSlideStyles.stepYearText}>{step.year}</Text>}
                            {step.isBrazil && <BrazilFlagIcon size={20}/>}
                        </View>
                    )}

                    <RichGlossaryText
                        text={step.text}
                        style={[
                            styles.fullImageOverlayBodyText,
                            isDesktop
                                    ? styles.fullImageOverlayBodyTextDesktop
                                    : {fontSize: fluid(17, 21), lineHeight: fluid(25, 31)},
                        ]}
                        isDesktop={isDesktop}
                        onSelectGlossary={onOpenGlossary}
                        onLeaveGlossary={onLeaveGlossary}
                    />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    fullImageSlideRoot: {
        width: "100%",
        justifyContent: "space-between",
        paddingTop: 24,
        paddingBottom: 72,
    },
    fullImageSlideRootMobile: {
        paddingTop: 16,
    },
    fullImageTopCredit: {
        paddingHorizontal: Spacing.lg,
    },
    fullImageTopCreditMobile: {
        paddingHorizontal: Spacing.md,
    },
    fullImageCreditRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        alignSelf: "flex-start",
        backgroundColor: "rgba(20, 17, 15, 0.55)",
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: Radii.full,
    },
    fullImageCreditText: {
        ...Typography.bodySmall,
        color: Colors.textPrimary,
        fontSize: 13,
        fontFamily: Typography.bodySemiBold.fontFamily,
    },
    fullImageBottomOverlay: {
        width: "100%",
        alignItems: "center",
    },
    fullImageBottomOverlayDesktop: {
        paddingHorizontal: Spacing.xxxl,
    },
    fullImageBottomOverlayMobile: {
        paddingHorizontal: Spacing.lg,
    },
    fullImageTextBackdrop: {
        maxWidth: 680,
        width: "100%",
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.xs,
    },
    fullImageOverlayBodyText: {
        ...Typography.body,
        fontSize: 18,
        lineHeight: 26,
        color: "#FFFFFF",
        textShadowColor: "rgba(0, 0, 0, 0.85)",
        textShadowOffset: {width: 0, height: 1},
        textShadowRadius: 8,
    },
    fullImageOverlayBodyTextDesktop: {
        fontSize: 21,
        lineHeight: 32,
    },
});
