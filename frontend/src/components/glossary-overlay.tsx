import {GLOSSARY, GlossaryEntry} from "@/data/glossary";
import {BookOpen, X} from "lucide-react-native";
import {Modal, PanResponder, Platform, Pressable, StyleSheet, Text, View} from "react-native";
import Animated, {
    Easing,
    Extrapolation,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import {scheduleOnRN} from "react-native-worklets";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Colors, Radii, Shadows, Spacing, Typography} from "@/constants/theme";
import {useCallback, useEffect, useMemo, useRef, useState} from "react";

const EASE_OUT_FLUID = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_IN_OUT_SMOOTH = Easing.bezier(0.4, 0, 0.2, 1);
const POPOVER_GAP = 14;
const POPOVER_TOP_SAFE_MARGIN = 68;

/** Tempo de hover contínuo (mouse) sobre um termo antes de abrir o verbete e registrar a interação. */
export const GLOSSARY_HOVER_INTENT_MS = 300;

export interface GlossaryAnchor {
    x: number;
    y: number;
    top?: number;
    bottom?: number;
}

/** Assinatura usada pelos slides para abrir um verbete do glossário. */
export type GlossarySelectHandler = (entry: GlossaryEntry, anchor?: GlossaryAnchor) => void;

export interface ActiveGlossaryState {
    entry: GlossaryEntry;
    anchor?: GlossaryAnchor;
}

const CATEGORY_LABELS: Record<GlossaryEntry["category"], string> = {
    conceito: "CONCEITO",
    pessoa: "PERSONALIDADE",
    organizacao: "ORGANIZAÇÃO",
    tecnica: "TÉCNICA",
};

export function GlossaryOverlay({
                                    activeState,
                                    isOpen,
                                    isDesktop,
                                    viewportWidth,
                                    viewportHeight,
                                    onHoverEnter,
                                    onHoverLeave,
                                    onRequestClose,
                                    onClose,
                                    onWheelScroll,
                                }: {
    activeState: ActiveGlossaryState | null;
    isOpen: boolean;
    isDesktop: boolean;
    viewportWidth: number;
    viewportHeight: number;
    onHoverEnter: () => void;
    onHoverLeave: () => void;
    onRequestClose: () => void;
    onClose: () => void;
    onWheelScroll?: (deltaY: number) => void;
}) {
    const isMounted = activeState !== null;

    useEffect(() => {
        if (Platform.OS !== "web" || !isMounted) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        return () => {
            if (previouslyFocused && document.contains(previouslyFocused)) {
                previouslyFocused.focus?.();
            }
        };
    }, [isMounted]);

    if (!activeState) return null;
    const {entry, anchor} = activeState;
    const categoryLabel = CATEGORY_LABELS[entry.category] ?? "GLOSSÁRIO";

    if (isDesktop && anchor) {
        return (
            <GlossaryDesktopPopover
                key={entry.id}
                entry={entry}
                anchor={anchor}
                categoryLabel={categoryLabel}
                isOpen={isOpen}
                viewportWidth={viewportWidth}
                viewportHeight={viewportHeight}
                onHoverEnter={onHoverEnter}
                onHoverLeave={onHoverLeave}
                onRequestClose={onRequestClose}
                onExited={onClose}
                onWheelScroll={onWheelScroll}
            />
        );
    }

    return (
        <GlossaryModalSheet
            entry={entry}
            categoryLabel={categoryLabel}
            isDesktop={isDesktop}
            onClose={onClose}
        />
    );
}

function GlossaryDesktopPopover({
                                    entry,
                                    anchor,
                                    categoryLabel,
                                    isOpen,
                                    viewportWidth,
                                    viewportHeight,
                                    onHoverEnter,
                                    onHoverLeave,
                                    onRequestClose,
                                    onExited,
                                    onWheelScroll,
                                }: {
    entry: GlossaryEntry;
    anchor: GlossaryAnchor;
    categoryLabel: string;
    isOpen: boolean;
    viewportWidth: number;
    viewportHeight: number;
    onHoverEnter: () => void;
    onHoverLeave: () => void;
    onRequestClose: () => void;
    onExited: () => void;
    onWheelScroll?: (deltaY: number) => void;
}) {
    const progress = useSharedValue(0);

    const cardWidth = Math.min(344, Math.max(260, viewportWidth - 32));
    const clampedLeft = Math.max(
        16,
        Math.min(anchor.x - cardWidth / 2, viewportWidth - cardWidth - 16)
    );
    const termTop = anchor.top ?? anchor.y - 14;
    const termBottom = anchor.bottom ?? anchor.y + 8;
    const spaceBelow = viewportHeight - termBottom - 16;
    const spaceAbove = termTop - POPOVER_TOP_SAFE_MARGIN;
    const showAbove = spaceBelow < 230 && spaceAbove > spaceBelow;

    const verticalPosition = showAbove
        ? {
            bottom: Math.min(
                viewportHeight - POPOVER_TOP_SAFE_MARGIN,
                Math.max(16, viewportHeight - termTop + POPOVER_GAP)
            ),
        }
        : {
            top: Math.max(POPOVER_TOP_SAFE_MARGIN, termBottom + POPOVER_GAP),
        };

    const caretLeft = Math.max(18, Math.min(anchor.x - clampedLeft - 5, cardWidth - 28));

    useEffect(() => {
        if (isOpen) {
            const raf = requestAnimationFrame(() => {
                progress.set(
                    withTiming(1, {
                        duration: 240,
                        easing: EASE_OUT_FLUID,
                    })
                );
            });
            return () => cancelAnimationFrame(raf);
        }

        progress.set(
            withTiming(
                0,
                {
                    duration: 180,
                    easing: EASE_IN_OUT_SMOOTH,
                },
                (finished) => {
                    if (finished) {
                        scheduleOnRN(onExited);
                    }
                }
            )
        );
    }, [isOpen, progress, onExited]);

    useEffect(() => {
        if (Platform.OS !== "web" || !isOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onRequestClose();
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onRequestClose]);

    const animatedStyle = useAnimatedStyle(() => {
        const p = progress.value;
        const startOffsetY = showAbove ? 10 : -10;
        return {
            opacity: p,
            transform: [
                {translateY: interpolate(p, [0, 1], [startOffsetY, 0])},
                {scale: interpolate(p, [0, 1], [0.95, 1])},
            ],
        };
    });

    const handleWheel = useCallback(
        (e: any) => {
            if (!onWheelScroll) return;
            const native = e?.nativeEvent ?? e;
            const rawY = native?.deltaY;
            if (typeof rawY !== "number" || rawY === 0) return;

            const deltaMode = native?.deltaMode ?? 0;
            const pixelDeltaY =
                deltaMode === 1
                    ? rawY * 32
                    : deltaMode === 2
                        ? rawY * viewportHeight
                        : rawY;

            onWheelScroll(pixelDeltaY);
        },
        [onWheelScroll, viewportHeight]
    );

    const webProps =
        Platform.OS === "web"
            ? {
                onMouseEnter: onHoverEnter,
                onMouseLeave: onHoverLeave,
                onWheel: handleWheel,
            }
            : {};

    return (
        <Animated.View
            accessibilityLiveRegion="polite"
            style={[
                styles.desktopPopoverCard,
                {width: cardWidth, left: clampedLeft},
                verticalPosition,
                animatedStyle,
            ]}
            {...(webProps as any)}
        >
            <View
                pointerEvents="none"
                style={[
                    styles.popoverCaret,
                    showAbove ? styles.popoverCaretBottom : styles.popoverCaretTop,
                    {left: caretLeft},
                ]}
            />

            <View style={styles.glossaryCardHeader}>
                <View style={styles.glossaryCategoryRow}>
                    <BookOpen size={13} color={Colors.accentPrimary}/>
                    <Text style={styles.glossaryCategoryText}>{categoryLabel}</Text>
                </View>

                <GlossaryCloseButton onPress={onRequestClose} iconSize={14}/>
            </View>

            <Text accessibilityRole="header" style={styles.glossaryTermTitle}>{entry.term}</Text>
            {entry.extraInfo && (
                <Text style={styles.glossaryExtraInfoText}>{entry.extraInfo}</Text>
            )}
            <Text style={styles.glossaryDescriptionText}>{entry.summary}</Text>
        </Animated.View>
    );
}

function GlossaryModalSheet({
                                entry,
                                categoryLabel,
                                isDesktop,
                                onClose,
                            }: {
    entry: GlossaryEntry;
    categoryLabel: string;
    isDesktop: boolean;
    onClose: () => void;
}) {
    const insets = useSafeAreaInsets();
    const [isClosing, setIsClosing] = useState(false);
    const progress = useSharedValue(0);
    const dragY = useSharedValue(0);
    const sheetHeight = useSharedValue(280);

    useEffect(() => {
        const raf = requestAnimationFrame(() => {
            progress.set(
                withTiming(1, {
                    duration: isDesktop ? 220 : 300,
                    easing: EASE_OUT_FLUID,
                })
            );
        });
        return () => cancelAnimationFrame(raf);
    }, [isDesktop, progress]);

    const requestClose = useCallback(() => {
        if (isClosing) return;
        setIsClosing(true);

        progress.set(
            withTiming(
                0,
                {
                    duration: isDesktop ? 160 : 210,
                    easing: EASE_IN_OUT_SMOOTH,
                },
                (finished) => {
                    if (finished) {
                        scheduleOnRN(onClose);
                    }
                }
            )
        );
    }, [isClosing, isDesktop, progress, onClose]);

    useEffect(() => {
        if (Platform.OS !== "web") return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") requestClose();
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [requestClose]);

    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponder: (_evt, gesture) =>
                    !isDesktop && gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
                onPanResponderMove: (_evt, gesture) => {
                    if (gesture.dy >= 0) {
                        dragY.set(gesture.dy);
                    } else {
                        dragY.set(gesture.dy * 0.14);
                    }
                },
                onPanResponderRelease: (_evt, gesture) => {
                    if (gesture.dy > 64 || gesture.vy > 0.45) {
                        requestClose();
                        return;
                    }
                    dragY.set(withSpring(0, {damping: 22, stiffness: 260}));
                },
                onPanResponderTerminate: () => {
                    dragY.set(withSpring(0, {damping: 22, stiffness: 260}));
                },
            }),
        [isDesktop, dragY, requestClose]
    );

    const backdropStyle = useAnimatedStyle(() => {
        const dragFade = interpolate(
            Math.max(0, dragY.value),
            [0, 220],
            [1, 0.2],
            Extrapolation.CLAMP
        );
        return {
            opacity: progress.value * dragFade,
        };
    });

    const cardAnimatedStyle = useAnimatedStyle(() => {
        if (!isDesktop) {
            const closedOffset = Math.max(sheetHeight.value + 36, 240);
            const baseY = (1 - progress.value) * closedOffset;
            return {
                transform: [{translateY: baseY + dragY.value}],
            };
        }

        return {
            opacity: progress.value,
            transform: [
                {translateY: interpolate(progress.value, [0, 1], [10, 0])},
                {scale: interpolate(progress.value, [0, 1], [0.96, 1])},
            ],
        };
    });

    return (
        <Modal
            visible
            transparent
            animationType="none"
            statusBarTranslucent
            onRequestClose={requestClose}
        >
            <View style={[styles.modalContainer, !isDesktop && styles.modalContainerMobile]}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Fechar glossário"
                    style={StyleSheet.absoluteFill}
                    onPress={requestClose}
                >
                    <Animated.View style={[styles.modalBackdropFill, backdropStyle]}/>
                </Pressable>

                <Animated.View
                    accessibilityViewIsModal
                    onLayout={(e) => {
                        const h = e.nativeEvent.layout.height;
                        if (h > 60) {
                            sheetHeight.set(h);
                        }
                    }}
                    style={[
                        styles.glossaryCard,
                        !isDesktop && styles.glossaryCardMobile,
                        !isDesktop && {
                            paddingBottom: Math.max(insets.bottom, Spacing.md) + Spacing.md,
                        },
                        cardAnimatedStyle,
                    ]}
                    {...(!isDesktop ? panResponder.panHandlers : {})}
                >
                    {!isDesktop && <View style={styles.sheetDragHandle}/>}

                    <View style={styles.glossaryCardHeader}>
                        <View style={styles.glossaryCategoryRow}>
                            <BookOpen size={13} color={Colors.accentPrimary}/>
                            <Text style={styles.glossaryCategoryText}>{categoryLabel}</Text>
                        </View>

                        <GlossaryCloseButton onPress={requestClose} iconSize={16}/>
                    </View>

                    <Text accessibilityRole="header" style={styles.glossaryTermTitle}>{entry.term}</Text>
                    {entry.extraInfo && (
                        <Text style={styles.glossaryExtraInfoText}>{entry.extraInfo}</Text>
                    )}
                    <Text style={styles.glossaryDescriptionText}>{entry.summary}</Text>
                </Animated.View>
            </View>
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

    const resolveAnchor = (target: any, clientX?: number, clientY?: number): GlossaryAnchor | undefined => {
        let matchedRect: DOMRect | undefined;
        const rects = target?.getClientRects?.();
        if (rects && rects.length > 0 && typeof clientY === "number") {
            for (let i = 0; i < rects.length; i++) {
                const r = rects[i];
                if (clientY >= r.top - 4 && clientY <= r.bottom + 4) {
                    matchedRect = r;
                    break;
                }
            }
            if (!matchedRect) matchedRect = rects[0];
        } else {
            matchedRect = target?.getBoundingClientRect?.();
        }

        if (matchedRect && matchedRect.width > 0 && matchedRect.height > 0) {
            const x =
                typeof clientX === "number"
                    ? Math.max(matchedRect.left, Math.min(clientX, matchedRect.right))
                    : matchedRect.left + matchedRect.width / 2;
            return {
                x,
                y: matchedRect.bottom,
                top: matchedRect.top,
                bottom: matchedRect.bottom,
            };
        }

        if (typeof clientX === "number" && typeof clientY === "number") {
            return {x: clientX, y: clientY};
        }
        return undefined;
    };

    const extractAnchorFromEvent = (e: any): GlossaryAnchor | undefined => {
        const native = e?.nativeEvent ?? e;
        const x = native?.clientX ?? native?.pageX;
        const y = native?.clientY ?? native?.pageY;
        return resolveAnchor(e?.currentTarget, x, y);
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
                                const target = e?.currentTarget;
                                const native = e?.nativeEvent ?? e;
                                const clientX = native?.clientX ?? native?.pageX;
                                const clientY = native?.clientY ?? native?.pageY;
                                const fallbackAnchor = resolveAnchor(target, clientX, clientY);
                                clearHoverTimer();
                                hoverTimerRef.current = setTimeout(() => {
                                    hoverTimerRef.current = null;
                                    const freshAnchor = resolveAnchor(target, clientX, clientY) ?? fallbackAnchor;
                                    onSelectGlossary(entry, freshAnchor);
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
                                onSelectGlossary(entry, resolveAnchor(e.currentTarget));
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
        ...Platform.select({
            web: {boxShadow: "0 16px 40px rgba(0, 0, 0, 0.58)" as any},
        }),
    },
    popoverCaret: {
        position: "absolute",
        width: 10,
        height: 10,
        backgroundColor: Colors.bgElevated,
        transform: [{rotate: "45deg"}],
    },
    popoverCaretTop: {
        top: -6,
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderColor: Colors.borderStrong,
    },
    popoverCaretBottom: {
        bottom: -6,
        borderBottomWidth: 1,
        borderRightWidth: 1,
        borderColor: Colors.borderStrong,
    },
    modalContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: Spacing.lg,
    },
    modalContainerMobile: {
        alignItems: "stretch",
        justifyContent: "flex-end",
        padding: 0,
    },
    modalBackdropFill: {
        ...StyleSheet.absoluteFill,
        backgroundColor: Colors.bgOverlay,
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
        borderTopLeftRadius: Radii.xl,
        borderTopRightRadius: Radii.xl,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        borderBottomWidth: 0,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        paddingTop: Spacing.sm + 2,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.xxl,
        ...Platform.select({
            web: {touchAction: "none" as any},
        }),
    },
    sheetDragHandle: {
        width: 38,
        height: 4,
        borderRadius: Radii.full,
        backgroundColor: Colors.borderStrong,
        alignSelf: "center",
        marginBottom: Spacing.md,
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