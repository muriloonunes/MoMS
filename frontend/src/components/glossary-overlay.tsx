import {GLOSSARY, GlossaryEntry} from "@/data/glossary";
import {BookOpen, X} from "lucide-react-native";
import {Modal, Platform, Pressable, StyleSheet, Text, View} from "react-native";
import {Colors, Radii, Shadows, Spacing, Typography} from "@/constants/theme";
import {useEffect, useMemo, useRef} from "react";

/** Tempo de hover contínuo (mouse) sobre um termo antes de abrir o verbete e registrar a interação. */
export const GLOSSARY_HOVER_INTENT_MS = 300;

/** Assinatura usada pelos slides para abrir um verbete do glossário. */
export type GlossarySelectHandler = (entry: GlossaryEntry, anchor?: { x: number; y: number }) => void;

export interface ActiveGlossaryState {
    entry: GlossaryEntry;
    anchor?: { x: number; y: number };
}

const CATEGORY_LABELS: Record<GlossaryEntry["category"], string> = {
    conceito: "CONCEITO",
    pessoa: "PERSONALIDADE",
    organizacao: "ORGANIZAÇÃO",
    tecnica: "TÉCNICA",
};

export function GlossaryOverlay({
                                    activeState,
                                    isDesktop,
                                    viewportWidth,
                                    viewportHeight,
                                    onHoverEnter,
                                    onHoverLeave,
                                    onClose,
                                }: {
    activeState: ActiveGlossaryState | null;
    isDesktop: boolean;
    viewportWidth: number;
    viewportHeight: number;
    onHoverEnter: () => void;
    onHoverLeave: () => void;
    onClose: () => void;
}) {
    const isOpen = activeState !== null;

    // Web: Esc fecha o verbete e o foco volta para o elemento que estava focado antes de abri-lo.
    useEffect(() => {
        if (Platform.OS !== "web" || !isOpen) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            if (previouslyFocused && document.contains(previouslyFocused)) {
                previouslyFocused.focus?.();
            }
        };
    }, [isOpen, onClose]);

    if (!activeState) return null;
    const {entry, anchor} = activeState;
    const categoryLabel = CATEGORY_LABELS[entry.category] ?? "GLOSSÁRIO";

    if (isDesktop && anchor) {
        const cardWidth = 340;
        const clampedLeft = Math.max(
            16,
            Math.min(anchor.x - cardWidth / 2, viewportWidth - cardWidth - 24)
        );
        const showAbove = anchor.y > viewportHeight * 0.62;
        const topPosition = showAbove
            ? Math.max(70, anchor.y - 190)
            : Math.min(viewportHeight - 200, anchor.y + 18);

        const webMouseProps =
            Platform.OS === "web"
                ? {onMouseEnter: onHoverEnter, onMouseLeave: onHoverLeave}
                : {};

        return (
            <View
                accessibilityLiveRegion="polite"
                style={[
                    styles.desktopPopoverCard,
                    {width: cardWidth, left: clampedLeft, top: topPosition},
                ]}
                {...(webMouseProps as any)}
            >
                <View style={styles.glossaryCardHeader}>
                    <View style={styles.glossaryCategoryRow}>
                        <BookOpen size={13} color={Colors.accentPrimary}/>
                        <Text style={styles.glossaryCategoryText}>{categoryLabel}</Text>
                    </View>

                    <GlossaryCloseButton onPress={onClose} iconSize={14}/>
                </View>

                <Text accessibilityRole="header" style={styles.glossaryTermTitle}>{entry.term}</Text>
                {entry.extraInfo && (
                    <Text style={styles.glossaryExtraInfoText}>{entry.extraInfo}</Text>
                )}
                <Text style={styles.glossaryDescriptionText}>{entry.summary}</Text>
            </View>
        );
    }

    return (
        <Modal
            visible={!!activeState}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar glossário"
                style={[styles.modalBackdrop, !isDesktop && styles.modalBackdropMobile]}
                onPress={onClose}
            >
                <Pressable
                    accessibilityViewIsModal
                    accessible={false}
                    style={[styles.glossaryCard, !isDesktop && styles.glossaryCardMobile]}
                    onPress={(e) => e.stopPropagation()}
                >
                    <View style={styles.glossaryCardHeader}>
                        <View style={styles.glossaryCategoryRow}>
                            <BookOpen size={13} color={Colors.accentPrimary}/>
                            <Text style={styles.glossaryCategoryText}>{categoryLabel}</Text>
                        </View>

                        <GlossaryCloseButton onPress={onClose} iconSize={16}/>
                    </View>

                    <Text accessibilityRole="header" style={styles.glossaryTermTitle}>{entry.term}</Text>
                    {entry.extraInfo && (
                        <Text style={styles.glossaryExtraInfoText}>{entry.extraInfo}</Text>
                    )}
                    <Text style={styles.glossaryDescriptionText}>{entry.summary}</Text>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

function GlossaryCloseButton({onPress, iconSize}: { onPress: () => void; iconSize: number }) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel="Fechar glossário"
            style={styles.glossaryCloseBtn}
        >
            <X size={iconSize} color={Colors.textSecondary}/>
        </Pressable>
    );
}

export function RichGlossaryText({
                              text,
                              style,
                              isDesktop,
                              onSelectGlossary,
                              onLeaveGlossary,
                          }: {
    text: string;
    style?: any;
    isDesktop: boolean;
    onSelectGlossary: GlossarySelectHandler;
    onLeaveGlossary: () => void;
}) {
    const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearHoverTimer = () => {
        if (hoverTimerRef.current) {
            clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = null;
        }
    };

    useEffect(() => clearHoverTimer, []);

    const segments = useMemo(() => {
        const result: {
            type: "text" | "glossary";
            content: string;
            entry?: GlossaryEntry;
        }[] = [];

        const pattern = /\[\[([^\]|]+)(?:\|([^\]]+))?]]/g;
        let lastIndex = 0;
        let match: RegExpExecArray | null;

        while ((match = pattern.exec(text)) !== null) {
            if (match.index > lastIndex) {
                result.push({
                    type: "text",
                    content: text.slice(lastIndex, match.index),
                });
            }

            const rawId = match[1].trim().toLowerCase();
            const label = (match[2] ?? match[1]).trim();
            const entry: GlossaryEntry = GLOSSARY[rawId] ?? {
                id: rawId,
                term: label,
                category: "conceito",
                summary: "Verbete em catalogação pela equipe de curadoria do MoMS.",
            };
            result.push({type: "glossary", content: label, entry});

            lastIndex = pattern.lastIndex;
        }

        if (lastIndex < text.length) {
            result.push({type: "text", content: text.slice(lastIndex)});
        }

        return result;
    }, [text]);

    const extractAnchorFromEvent = (e: any): { x: number; y: number } | undefined => {
        const native = e?.nativeEvent ?? e;
        const x = native?.clientX ?? native?.pageX;
        const y = native?.clientY ?? native?.pageY;
        if (typeof x === "number" && typeof y === "number") return {x, y};
        return undefined;
    };

    return (
        <Text style={style}>
            {segments.map((seg, idx) => {
                if (seg.type === "text" || !seg.entry) {
                    return <Text key={idx}>{seg.content}</Text>;
                }

                const entry = seg.entry;

                // Mouse: só abre (e registra a interação) depois de GLOSSARY_HOVER_INTENT_MS de hover contínuo,
                // para um simples passar do cursor pelo texto não contar como "abrir o glossário".
                const webHoverProps =
                    Platform.OS === "web" && isDesktop
                        ? {
                            onMouseEnter: (e: any) => {
                                const anchor = extractAnchorFromEvent(e);
                                clearHoverTimer();
                                hoverTimerRef.current = setTimeout(() => {
                                    hoverTimerRef.current = null;
                                    onSelectGlossary(entry, anchor);
                                }, GLOSSARY_HOVER_INTENT_MS);
                            },
                            onMouseLeave: () => {
                                clearHoverTimer();
                                onLeaveGlossary();
                            },
                        }
                        : {};

                // Teclado e leitor de tela: o termo é um botão focável que abre o verbete com Enter/Espaço.
                const accessibilityProps =
                    Platform.OS === "web"
                        ? {
                            tabIndex: 0,
                            onKeyDown: (e: any) => {
                                if (e.key !== "Enter" && e.key !== " ") return;
                                e.preventDefault();
                                const rect = e.currentTarget?.getBoundingClientRect?.();
                                onSelectGlossary(
                                    entry,
                                    rect ? {x: rect.left + rect.width / 2, y: rect.bottom} : undefined,
                                );
                            },
                        }
                        : {};

                return (
                    <Text
                        key={idx}
                        onPress={(e: any) =>
                            onSelectGlossary(entry, extractAnchorFromEvent(e))
                        }
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel={`${seg.content}. Abrir definição de ${entry.term}`}
                        style={styles.glossaryInlineTerm}
                        {...(accessibilityProps as any)}
                        {...(webHoverProps as any)}
                    >
                        {seg.content}
                    </Text>
                );
            })}
        </Text>
    );
}

const styles = StyleSheet.create({
    desktopPopoverCard: {
        position: "absolute",
        zIndex: 100,
        backgroundColor: Colors.bgElevated,
        borderWidth: 1,
        borderColor: Colors.borderStrong,
        borderRadius: Radii.md,
        padding: Spacing.md,
        ...Shadows.modal,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: Colors.bgOverlay,
        alignItems: "center",
        justifyContent: "center",
        padding: Spacing.lg,
    },
    modalBackdropMobile: {
        justifyContent: "flex-end",
        padding: 0,
    },
    glossaryCard: {
        maxWidth: 420,
        width: "100%",
        backgroundColor: Colors.bgElevated,
        borderWidth: 1,
        borderColor: Colors.borderStrong,
        borderRadius: Radii.lg,
        padding: Spacing.lg,
        ...Shadows.modal,
    },
    glossaryCardMobile: {
        maxWidth: "100%",
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        paddingBottom: Spacing.xxl,
    },
    glossaryCardHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: Spacing.xs,
    },
    glossaryCategoryRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    glossaryCategoryText: {
        ...Typography.badge,
        color: Colors.accentPrimary,
    },
    glossaryCloseBtn: {
        // Alvo de toque de 44 px, compensado com margem negativa para não alterar o layout do cabeçalho.
        width: 44,
        height: 44,
        margin: -12,
        alignItems: "center",
        justifyContent: "center",
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    glossaryTermTitle: {
        ...Typography.h3,
        color: Colors.textPrimary,
        marginBottom: 2,
    },
    glossaryExtraInfoText: {
        ...Typography.coordinate,
        fontSize: 11,
        color: Colors.accentPrimary,
        marginBottom: Spacing.xs + 2,
    },
    glossaryDescriptionText: {
        ...Typography.bodySmall,
        color: Colors.textSecondary,
        lineHeight: 20,
    },
    glossaryInlineTerm: {
        color: Colors.accentPrimaryHover,
        fontFamily: Typography.bodySemiBold.fontFamily,
        textDecorationLine: "underline",
        textDecorationStyle: "dotted",
        textDecorationColor: Colors.accentPrimary,
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
})