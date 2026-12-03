import React from "react";
import {StyleSheet, Text, View} from "react-native";
import {Colors, Spacing} from "@/constants/theme";
import {StoryStep} from "@/data/museum-section";
import {GlossaryEntry} from "@/data/glossary";
import {RichGlossaryText} from "@/components/glossary-overlay";
import {BrazilFlagIcon} from "../brazil-flag-icon";
import {sharedSlideStyles} from "../shared-styles";

/**
 * Slide narrativo para passos com `layout: "text-only"`.
 *
 * - Apresenta uma página com fundo sólido que cobre as camadas de imagem de fundo,
 *   servindo como respiro editorial centralizado (máximo de 620px de largura) entre sequências visuais.
 * - Usa `minHeight: pageHeight` sem `ScrollView` aninhado para que textos longos cresçam naturalmente
 *   no fluxo da rolagem principal (tanto no desktop quanto no mobile) sem cortes nem conflito de gestos.
 * - Suporta destaque para marcos brasileiros (`isBrazil`), ano, título e termos interativos do glossário.
 */
export function TextOnlyStorySlide({
                                       step,
                                       pageHeight,
                                       isDesktop,
                                       onOpenGlossary,
                                       onLeaveGlossary,
                                   }: {
    step: StoryStep;
    pageHeight: number;
    isDesktop: boolean;
    onOpenGlossary: (entry: GlossaryEntry, anchor?: { x: number; y: number }) => void;
    onLeaveGlossary: () => void;
}) {
    return (
        <View
            style={[
                styles.textOnlySlideRoot,
                {minHeight: pageHeight},
                !isDesktop && styles.textOnlySlideRootMobile,
            ]}
        >
            <View
                style={[
                    styles.textOnlyContainer,
                    step.isBrazil && sharedSlideStyles.brazilHighlightBorder,
                ]}
            >
                {(step.year || (!step.title && step.isBrazil)) && (
                    <View style={sharedSlideStyles.metaBadgeRow}>
                        {step.year && <Text style={sharedSlideStyles.stepYearText}>{step.year}</Text>}
                        {!step.title && step.isBrazil && <BrazilFlagIcon size={20}/>}
                    </View>
                )}

                {step.title && (
                    <View style={sharedSlideStyles.headingWithFlagRow}>
                        <Text style={[sharedSlideStyles.stepHeadingInline, !isDesktop && {fontSize: 24, lineHeight: 30}]}>
                            {step.title}
                        </Text>
                        {step.isBrazil && <BrazilFlagIcon size={22}/>}
                    </View>
                )}

                <RichGlossaryText
                    text={step.text}
                    style={[
                        sharedSlideStyles.editorialBodyText,
                        isDesktop ? {fontSize: 18, lineHeight: 30} : {fontSize: 16, lineHeight: 25},
                    ]}
                    isDesktop={isDesktop}
                    onSelectGlossary={onOpenGlossary}
                    onLeaveGlossary={onLeaveGlossary}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    textOnlySlideRoot: {
        width: "100%",
        backgroundColor: Colors.bgPrimary,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: Spacing.xl,
        paddingVertical: 72,
        borderBottomWidth: 1,
        borderBottomColor: Colors.borderSubtle,
    },
    textOnlySlideRootMobile: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: 64,
    },
    textOnlyContainer: {
        maxWidth: 620,
        width: "100%",
    },
});
