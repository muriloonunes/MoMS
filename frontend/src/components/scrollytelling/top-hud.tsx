import React, {useEffect, useMemo, useState} from "react";
import {Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View} from "react-native";
import Animated from "react-native-reanimated";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Compass, Home, X} from "lucide-react-native";
import {Colors, Radii, Shadows, Spacing, Typography} from "@/constants/theme";
import {SECOES, SectionData} from "@/data/museum-section";

/**
 * Barra superior fixa (HUD) exibida durante toda a leitura da seção.
 *
 * Contém:
 * - Botão de retorno à tela inicial (`Home`);
 * - Seletor interativo da seção ativa (abre dropdown centralizado no desktop e bottom sheet no mobile
 *   para pular diretamente para qualquer era do museu);
 * - Atalhos diretos para seção anterior e próxima seção (botões rotulados no desktop e botões
 *   compactos de seta no mobile);
 * - Barra de progresso horizontal de 2px na base que reflete o percentual rolado na seção.
 */
export function TopHud({
                           section,
                           isDesktop,
                           prevSectionId,
                           nextSectionId,
                           pageNumber,
                           totalPages,
                           onBackHome,
                           onSelectSection,
                           progressBarStyle,
                       }: {
    section: SectionData;
    isDesktop: boolean;
    prevSectionId: SectionData["sectionId"] | null;
    nextSectionId: SectionData["sectionId"] | null;
    /** Página atual da seção (começando em 1), usada para anunciar o progresso a leitores de tela. */
    pageNumber: number;
    totalPages: number;
    onBackHome: () => void;
    onSelectSection?: (sectionId: SectionData["sectionId"]) => void;
    progressBarStyle: any;
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const insets = useSafeAreaInsets();

    const orderedSections = useMemo(
        () => Object.values(SECOES).sort((a, b) => Number(a.sectionId) - Number(b.sectionId)),
        []
    );

    const prevSection = prevSectionId ? SECOES[prevSectionId] : null;
    const nextSection = nextSectionId ? SECOES[nextSectionId] : null;
    const canNavigateSections = Boolean(onSelectSection);

    useEffect(() => {
        if (Platform.OS !== "web" || !menuOpen) return;

        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setMenuOpen(false);
            }
        };

        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, [menuOpen]);

    const handleJumpToSection = (targetId: SectionData["sectionId"]) => {
        setMenuOpen(false);
        if (targetId !== section.sectionId) {
            onSelectSection?.(targetId);
        }
    };

    const sectionPickerItems = orderedSections.map((item) => {
        const isCurrent = item.sectionId === section.sectionId;
        const paddedNumber = item.sectionId.padStart(2, "0");

        return (
            <Pressable
                key={item.sectionId}
                onPress={() => handleJumpToSection(item.sectionId)}
                accessibilityRole="button"
                accessibilityState={{selected: isCurrent}}
                accessibilityLabel={`Ir para ${item.code}: ${item.title}`}
                style={({hovered, pressed}: any) => [
                    styles.menuItem,
                    isCurrent && styles.menuItemActive,
                    hovered && !isCurrent && styles.menuItemHover,
                    pressed && {opacity: 0.85},
                ]}
            >
                <View style={[styles.menuIndexPill, isCurrent && styles.menuIndexPillActive]}>
                    <Text style={[styles.menuIndexText, isCurrent && styles.menuIndexTextActive]}>
                        {paddedNumber}
                    </Text>
                </View>

                <View style={styles.menuItemTextCol}>
                    <Text style={[styles.menuItemPeriod, isCurrent && styles.menuItemPeriodActive]}>
                        {item.period}
                    </Text>
                    <Text
                        style={[styles.menuItemTitle, isCurrent && styles.menuItemTitleActive]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                    >
                        {item.title}
                    </Text>
                </View>

                {isCurrent ? (
                    <View style={styles.menuCurrentBadge}>
                        <Check size={12} color={Colors.accentPrimary}/>
                    </View>
                ) : (
                    <ChevronRight size={16} color={Colors.textMuted}/>
                )}
            </Pressable>
        );
    });

    return (
        <View style={styles.topHud}>
            <View style={[styles.topHudBar, !isDesktop && styles.topHudBarMobile]}>
                {/* Esquerda: Voltar para Home */}
                <Pressable
                    onPress={onBackHome}
                    accessibilityRole="button"
                    accessibilityLabel="Voltar para a página inicial do museu"
                    hitSlop={6}
                    style={({pressed, hovered}: any) => [
                        styles.hudIconButton,
                        isDesktop && styles.hudLabeledButton,
                        hovered && styles.hudButtonHover,
                        pressed && {opacity: 0.8},
                    ]}
                >
                    <Home size={16} color={Colors.textPrimary}/>
                    {isDesktop && <Text style={styles.hudButtonText}>Início</Text>}
                </Pressable>

                {/* Centro: Seletor de seção (abre menu de salto direto) */}
                <View style={[styles.hudCenterContainer, !isDesktop && styles.hudCenterContainerMobile]}>
                    <Pressable
                        onPress={() => canNavigateSections && setMenuOpen((prev) => !prev)}
                        disabled={!canNavigateSections}
                        accessibilityRole="button"
                        accessibilityLabel={
                            canNavigateSections
                                ? `Seção atual: ${section.code} - ${section.title}. Toque para escolher outra seção.`
                                : `${section.code}: ${section.title}`
                        }
                        accessibilityState={{expanded: menuOpen}}
                        style={({hovered, pressed}: any) => [
                            styles.hudSectionTrigger,
                            !isDesktop && styles.hudSectionTriggerMobile,
                            hovered && canNavigateSections && styles.hudSectionTriggerHover,
                            menuOpen && styles.hudSectionTriggerOpen,
                            pressed && {opacity: 0.8},
                        ]}
                    >
                        {isDesktop ? (
                            <>
                                <Text style={styles.hudCodeText}>{section.code}:</Text>
                                <Text
                                    style={styles.hudSectionTitle}
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                >
                                    {section.title}
                                </Text>
                                {canNavigateSections &&
                                    (menuOpen ? (
                                        <ChevronUp size={15} color={Colors.accentPrimary}/>
                                    ) : (
                                        <ChevronDown size={15} color={Colors.textSecondary}/>
                                    ))}
                            </>
                        ) : (
                            <>
                                <View style={styles.hudMobileCodeRow}>
                                    <Text style={styles.hudCodeText}>{section.code}</Text>
                                    {canNavigateSections &&
                                        (menuOpen ? (
                                            <ChevronUp size={13} color={Colors.accentPrimary}/>
                                        ) : (
                                            <ChevronDown size={13} color={Colors.accentPrimary}/>
                                        ))}
                                </View>
                                <Text
                                    style={[styles.hudSectionTitle, styles.hudSectionTitleMobile]}
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                >
                                    {section.title}
                                </Text>
                            </>
                        )}
                    </Pressable>
                </View>

                {/* Direita: Atalhos de seção anterior e próxima */}
                {canNavigateSections && (
                    <View style={styles.hudNavControls}>
                        <Pressable
                            onPress={() => prevSectionId && onSelectSection?.(prevSectionId)}
                            disabled={!prevSectionId}
                            accessibilityRole="button"
                            accessibilityState={{disabled: !prevSectionId}}
                            accessibilityLabel={
                                prevSection
                                    ? `Ir para seção anterior: ${prevSection.code} - ${prevSection.title}`
                                    : "Não há seção anterior"
                            }
                            hitSlop={4}
                            {...(Platform.OS === "web" && prevSection
                                ? {title: `${prevSection.code}: ${prevSection.title}`}
                                : {}) as any}
                            style={({pressed, hovered}: any) => [
                                styles.hudIconButton,
                                isDesktop && styles.hudLabeledButton,
                                !prevSectionId && styles.hudButtonDisabled,
                                hovered && prevSectionId && styles.hudButtonHover,
                                pressed && prevSectionId && {opacity: 0.8},
                            ]}
                        >
                            <ChevronLeft
                                size={16}
                                color={prevSectionId ? Colors.textPrimary : Colors.textMuted}
                            />
                            {isDesktop && (
                                <Text
                                    style={[
                                        styles.hudButtonText,
                                        !prevSectionId && styles.hudButtonTextDisabled,
                                    ]}
                                >
                                    Anterior
                                </Text>
                            )}
                        </Pressable>

                        <Pressable
                            onPress={() => nextSectionId && onSelectSection?.(nextSectionId)}
                            disabled={!nextSectionId}
                            accessibilityRole="button"
                            accessibilityState={{disabled: !nextSectionId}}
                            accessibilityLabel={
                                nextSection
                                    ? `Ir para próxima seção: ${nextSection.code} - ${nextSection.title}`
                                    : "Você está na última seção"
                            }
                            hitSlop={4}
                            {...(Platform.OS === "web" && nextSection
                                ? {title: `${nextSection.code}: ${nextSection.title}`}
                                : {}) as any}
                            style={({pressed, hovered}: any) => [
                                styles.hudIconButton,
                                isDesktop && styles.hudLabeledButton,
                                !nextSectionId && styles.hudButtonDisabled,
                                hovered && nextSectionId && styles.hudButtonHover,
                                pressed && nextSectionId && {opacity: 0.8},
                            ]}
                        >
                            {isDesktop && (
                                <Text
                                    style={[
                                        styles.hudButtonText,
                                        !nextSectionId && styles.hudButtonTextDisabled,
                                    ]}
                                >
                                    Próxima
                                </Text>
                            )}
                            <ChevronRight
                                size={16}
                                color={nextSectionId ? Colors.textPrimary : Colors.textMuted}
                            />
                        </Pressable>
                    </View>
                )}
            </View>

            <View
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel="Progresso na seção"
                accessibilityValue={{min: 1, max: totalPages, now: pageNumber, text: `Trecho ${pageNumber} de ${totalPages}`}}
                style={styles.progressTrack}
            >
                <Animated.View style={[styles.progressFill, progressBarStyle]}/>
            </View>

            {/* Menu de salto direto entre seções (Dropdown no Desktop / Bottom Sheet no Mobile) */}
            <Modal
                visible={menuOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setMenuOpen(false)}
            >
                <Pressable
                    style={[
                        styles.menuBackdrop,
                        isDesktop ? styles.menuBackdropDesktop : styles.menuBackdropMobile,
                    ]}
                    onPress={() => setMenuOpen(false)}
                >
                    <Pressable
                        onPress={(e) => e.stopPropagation()}
                        style={[
                            styles.menuPanel,
                            isDesktop
                                ? styles.menuPanelDesktop
                                : [
                                    styles.menuPanelMobile,
                                    {paddingBottom: Math.max(insets.bottom, Spacing.md) + Spacing.sm},
                                ],
                        ]}
                    >
                        {!isDesktop && <View style={styles.sheetDragHandle}/>}

                        <View style={styles.menuHeader}>
                            <View style={styles.menuHeaderTitleRow}>
                                <Compass size={14} color={Colors.accentPrimary}/>
                                <Text style={styles.menuHeaderTitle}>IR PARA SEÇÃO</Text>
                            </View>
                            <Pressable
                                onPress={() => setMenuOpen(false)}
                                accessibilityRole="button"
                                accessibilityLabel="Fechar seletor de seções"
                                hitSlop={10}
                                style={({hovered, pressed}: any) => [
                                    styles.menuCloseBtn,
                                    hovered && styles.menuCloseBtnHover,
                                    pressed && {opacity: 0.75},
                                ]}
                            >
                                <X size={16} color={Colors.textSecondary}/>
                            </Pressable>
                        </View>

                        <ScrollView
                            style={styles.menuScroll}
                            contentContainerStyle={styles.menuListContent}
                            showsVerticalScrollIndicator={false}
                        >
                            {sectionPickerItems}
                        </ScrollView>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    topHud: {
        width: "100%",
        zIndex: 20,
        backgroundColor: Colors.bgPrimary,
        borderBottomWidth: 1,
        borderBottomColor: Colors.borderSubtle,
    },
    topHudBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: Spacing.md,
        height: 54,
        gap: Spacing.sm,
    },
    topHudBarMobile: {
        paddingHorizontal: Spacing.sm + 4,
        gap: Spacing.xs + 2,
    },
    hudIconButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 36,
        height: 36,
        paddingHorizontal: 8,
        borderRadius: Radii.sm,
        backgroundColor: Colors.bgSurface,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    hudLabeledButton: {
        gap: Spacing.xs + 2,
        paddingHorizontal: 11,
        height: 34,
    },
    hudButtonHover: {
        borderColor: Colors.accentPrimary,
        backgroundColor: Colors.bgElevated,
    },
    hudButtonDisabled: {
        opacity: 0.35,
        ...Platform.select({web: {cursor: "default" as any}}),
    },
    hudButtonText: {
        ...Typography.bodySmall,
        color: Colors.textPrimary,
    },
    hudButtonTextDisabled: {
        color: Colors.textMuted,
    },
    hudCenterContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        minWidth: 0,
    },
    hudCenterContainerMobile: {
        alignItems: "stretch",
    },
    hudSectionTrigger: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.xs + 2,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: Radii.sm,
        borderWidth: 1,
        borderColor: "transparent",
        maxWidth: "100%",
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    hudSectionTriggerMobile: {
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        gap: 1,
        paddingVertical: 4,
        paddingHorizontal: 6,
    },
    hudSectionTriggerHover: {
        backgroundColor: Colors.bgSurface,
        borderColor: Colors.borderStrong,
    },
    hudSectionTriggerOpen: {
        backgroundColor: Colors.bgSurface,
        borderColor: Colors.accentPrimary,
    },
    hudMobileCodeRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 3,
    },
    hudCodeText: {
        ...Typography.badge,
        color: Colors.accentPrimary,
    },
    hudSectionTitle: {
        ...Typography.bodySmall,
        color: Colors.textPrimary,
        flexShrink: 1,
    },
    hudSectionTitleMobile: {
        color: Colors.textPrimary,
        fontFamily: Typography.bodySemiBold.fontFamily,
        fontSize: 13,
        lineHeight: 17,
    },
    hudNavControls: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    progressTrack: {
        height: 2,
        width: "100%",
        backgroundColor: Colors.borderSubtle,
    },
    progressFill: {
        height: "100%",
        backgroundColor: Colors.accentPrimary,
    },
    menuBackdrop: {
        flex: 1,
    },
    menuBackdropDesktop: {
        backgroundColor: "rgba(12, 10, 9, 0.45)",
        alignItems: "center",
        justifyContent: "flex-start",
        paddingTop: 62,
        paddingHorizontal: Spacing.md,
    },
    menuBackdropMobile: {
        backgroundColor: Colors.bgOverlay,
        justifyContent: "flex-end",
    },
    menuPanel: {
        backgroundColor: Colors.bgSurface,
        borderWidth: 1,
        borderColor: Colors.borderStrong,
        ...Shadows.modal,
    },
    menuPanelDesktop: {
        width: "100%",
        maxWidth: 460,
        maxHeight: "75%",
        borderRadius: Radii.lg,
        padding: Spacing.md,
    },
    menuPanelMobile: {
        width: "100%",
        maxHeight: "80%",
        borderTopLeftRadius: Radii.xl,
        borderTopRightRadius: Radii.xl,
        borderBottomWidth: 0,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        paddingTop: Spacing.sm,
        paddingHorizontal: Spacing.md,
    },
    sheetDragHandle: {
        width: 38,
        height: 4,
        borderRadius: Radii.full,
        backgroundColor: Colors.borderStrong,
        alignSelf: "center",
        marginBottom: Spacing.sm + 2,
    },
    menuHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingBottom: Spacing.sm + 2,
        marginBottom: Spacing.xs + 2,
        borderBottomWidth: 1,
        borderBottomColor: Colors.borderSubtle,
    },
    menuHeaderTitleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xs + 2,
    },
    menuHeaderTitle: {
        ...Typography.badge,
        color: Colors.textSecondary,
    },
    menuCloseBtn: {
        width: 28,
        height: 28,
        borderRadius: Radii.sm,
        alignItems: "center",
        justifyContent: "center",
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    menuCloseBtnHover: {
        backgroundColor: Colors.bgElevated,
    },
    menuScroll: {
        flexGrow: 0,
    },
    menuListContent: {
        gap: Spacing.xs + 2,
        paddingTop: Spacing.xs,
    },
    menuItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm + 4,
        paddingVertical: 10,
        paddingHorizontal: Spacing.sm + 4,
        borderRadius: Radii.md,
        backgroundColor: Colors.bgPrimary,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    menuItemHover: {
        borderColor: Colors.borderStrong,
        backgroundColor: Colors.bgElevated,
    },
    menuItemActive: {
        borderColor: Colors.accentPrimary,
        backgroundColor: Colors.accentPrimaryMuted,
    },
    menuIndexPill: {
        width: 32,
        height: 32,
        borderRadius: Radii.sm,
        backgroundColor: Colors.bgSurface,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        alignItems: "center",
        justifyContent: "center",
    },
    menuIndexPillActive: {
        backgroundColor: Colors.accentPrimary,
        borderColor: Colors.accentPrimary,
    },
    menuIndexText: {
        ...Typography.coordinate,
        color: Colors.textSecondary,
    },
    menuIndexTextActive: {
        color: Colors.textInverse,
    },
    menuItemTextCol: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    menuItemPeriod: {
        ...Typography.badge,
        fontSize: 10,
        color: Colors.textMuted,
    },
    menuItemPeriodActive: {
        color: Colors.accentPrimary,
    },
    menuItemTitle: {
        ...Typography.bodySemiBold,
        fontSize: 14,
        lineHeight: 19,
        color: Colors.textPrimary,
    },
    menuItemTitleActive: {
        color: Colors.textPrimary,
    },
    menuCurrentBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 3,
        paddingVertical: 3,
        borderRadius: Radii.sm,
        backgroundColor: Colors.bgPrimary,
        borderWidth: 1,
        borderColor: Colors.accentPrimary,
    },
    menuCurrentBadgeText: {
        ...Typography.badge,
        fontSize: 9,
        color: Colors.accentPrimary,
    },
});

