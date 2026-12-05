import React, {ComponentRef, useCallback, useEffect, useMemo, useRef, useState} from "react";
import {
    Modal,
    PanResponder,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";
import Animated, {
    Easing,
    Extrapolation,
    interpolate,
    interpolateColor,
    SharedValue,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import {scheduleOnRN} from "react-native-worklets";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Check, ChevronDown, ChevronLeft, ChevronRight, Compass, Home, X} from "lucide-react-native";
import {Colors, Radii, Shadows, Spacing, Typography} from "@/constants/theme";
import {SECOES, SectionData} from "@/data/museum-section";

interface TriggerRect {
    x: number;
    y: number;
    width: number;
    height: number;
    hudBottom: number;
}

const EASE_OUT_FLUID = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_CLOSE_DESKTOP = Easing.bezier(0.32, 0.72, 0, 1);
const EASE_IN_OUT_SMOOTH = Easing.bezier(0.4, 0, 0.2, 1);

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
    pageNumber: number;
    totalPages: number;
    onBackHome: () => void;
    onSelectSection?: (sectionId: SectionData["sectionId"]) => void;
    progressBarStyle: any;
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [modalMounted, setModalMounted] = useState(false);
    const [triggerRect, setTriggerRect] = useState<TriggerRect | null>(null);
    const insets = useSafeAreaInsets();
    const {width: windowWidth, height: windowHeight} = useWindowDimensions();

    const hudRef = useRef<ComponentRef<typeof View>>(null);
    const triggerRef = useRef<ComponentRef<typeof View>>(null);

    const menuProgress = useSharedValue(0);
    const sheetDragY = useSharedValue(0);
    const mobileSheetHeight = useSharedValue(440);
    const desktopBodyHeight = useSharedValue(368);

    const orderedSections = useMemo(
        () => Object.values(SECOES).sort((a, b) => Number(a.sectionId) - Number(b.sectionId)),
        []
    );

    const prevSection = prevSectionId ? SECOES[prevSectionId] : null;
    const nextSection = nextSectionId ? SECOES[nextSectionId] : null;
    const canNavigateSections = Boolean(onSelectSection);

    const finishClose = useCallback((afterClose?: () => void) => {
        setModalMounted(false);
        sheetDragY.set(0);
        afterClose?.();
    }, [sheetDragY]);

    const closeMenu = useCallback((afterClose?: () => void) => {
        if (!modalMounted || !menuOpen) return;
        setMenuOpen(false);

        menuProgress.set(
            withTiming(
                0,
                {
                    duration: isDesktop ? 250 : 220,
                    easing: isDesktop ? EASE_CLOSE_DESKTOP : EASE_IN_OUT_SMOOTH,
                },
                (finished) => {
                    if (finished) {
                        scheduleOnRN(finishClose, afterClose);
                    }
                }
            )
        );
    }, [modalMounted, menuOpen, isDesktop, menuProgress, finishClose]);

    const startOpenAnimation = useCallback(() => {
        sheetDragY.set(0);
        menuProgress.set(0);
        setModalMounted(true);
        setMenuOpen(true);

        requestAnimationFrame(() => {
            menuProgress.set(
                withTiming(1, {
                    duration: isDesktop ? 320 : 320,
                    easing: EASE_OUT_FLUID,
                })
            );
        });
    }, [isDesktop, menuProgress, sheetDragY]);

    const openMenu = useCallback(() => {
        if (!canNavigateSections || modalMounted) return;

        if (isDesktop && triggerRef.current) {
            triggerRef.current.measureInWindow((tx, ty, tw, th) => {
                const applyAndOpen = (hudBottom: number) => {
                    if (tw > 0 && th > 0) {
                        setTriggerRect({
                            x: tx,
                            y: ty,
                            width: tw,
                            height: th,
                            hudBottom,
                        });
                    } else {
                        setTriggerRect(null);
                    }
                    startOpenAnimation();
                };

                if (hudRef.current) {
                    hudRef.current.measureInWindow((_hx, hy, _hw, hh) => {
                        applyAndOpen(hh > 0 ? hy + hh : ty + th + 12);
                    });
                } else {
                    applyAndOpen(ty + th + 12);
                }
            });
            return;
        }

        setTriggerRect(null);
        startOpenAnimation();
    }, [canNavigateSections, modalMounted, isDesktop, startOpenAnimation]);

    const toggleMenu = useCallback(() => {
        if (menuOpen) {
            closeMenu();
        } else {
            openMenu();
        }
    }, [menuOpen, closeMenu, openMenu]);

    useEffect(() => {
        if (Platform.OS !== "web" || !menuOpen) return;

        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                closeMenu();
            }
        };

        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, [menuOpen, closeMenu]);

    const handleJumpToSection = useCallback(
        (targetId: SectionData["sectionId"]) => {
            if (targetId !== section.sectionId) {
                closeMenu(() => onSelectSection?.(targetId));
            } else {
                closeMenu();
            }
        },
        [section.sectionId, closeMenu, onSelectSection]
    );

    const sheetPanResponder = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponder: (_evt, gesture) =>
                    !isDesktop && gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
                onPanResponderMove: (_evt, gesture) => {
                    if (gesture.dy >= 0) {
                        sheetDragY.set(gesture.dy);
                    } else {
                        sheetDragY.set(gesture.dy * 0.14);
                    }
                },
                onPanResponderRelease: (_evt, gesture) => {
                    if (gesture.dy > 70 || gesture.vy > 0.5) {
                        closeMenu();
                        return;
                    }
                    sheetDragY.set(withSpring(0, {damping: 22, stiffness: 260}));
                },
                onPanResponderTerminate: () => {
                    sheetDragY.set(withSpring(0, {damping: 22, stiffness: 260}));
                },
            }),
        [isDesktop, sheetDragY, closeMenu]
    );

    const desktopTargetWidth = Math.min(460, Math.max(320, windowWidth - Spacing.md * 2));
    const resolvedTrigger: TriggerRect = triggerRect ?? {
        x: Math.max(Spacing.md, (windowWidth - 280) / 2),
        y: 10,
        width: 280,
        height: 34,
        hudBottom: 57,
    };
    const triggerCenterX = resolvedTrigger.x + resolvedTrigger.width / 2;
    const desktopTargetLeft = Math.max(
        Spacing.md,
        Math.min(triggerCenterX - desktopTargetWidth / 2, windowWidth - desktopTargetWidth - Spacing.md)
    );
    const desktopMaxBodyHeight = Math.max(
        220,
        windowHeight - resolvedTrigger.y - resolvedTrigger.height - 28
    );

    const triggerChevronStyle = useAnimatedStyle(() => ({
        transform: [{rotate: `${interpolate(menuProgress.value, [0, 1], [0, 180])}deg`}],
    }));

    const chevronActiveOpacityStyle = useAnimatedStyle(() => ({
        opacity: interpolate(menuProgress.value, [0, 0.35], [0, 1], Extrapolation.CLAMP),
    }));

    const chevronIdleOpacityStyle = useAnimatedStyle(() => ({
        opacity: interpolate(menuProgress.value, [0, 0.35], [1, 0], Extrapolation.CLAMP),
    }));

    const desktopBackdropStyle = useAnimatedStyle(() => ({
        opacity: menuProgress.value,
    }));

    const desktopMorphShadowStyle = useAnimatedStyle(() => {
        const p = menuProgress.value;
        const startW = resolvedTrigger.width;
        const startH = resolvedTrigger.height;
        const endH = startH + 1 + Math.min(desktopBodyHeight.value, desktopMaxBodyHeight);

        return {
            left: interpolate(p, [0, 0.88], [resolvedTrigger.x, desktopTargetLeft], Extrapolation.CLAMP),
            width: interpolate(p, [0, 0.88], [startW, desktopTargetWidth], Extrapolation.CLAMP),
            height: interpolate(p, [0, 1], [startH, endH]),
            borderRadius: interpolate(p, [0, 1], [Radii.sm, Radii.lg]),
            opacity: interpolate(p, [0, 0.35], [0, 1], Extrapolation.CLAMP),
        };
    });

    const desktopMorphShellStyle = useAnimatedStyle(() => {
        const p = menuProgress.value;
        const startW = resolvedTrigger.width;
        const startH = resolvedTrigger.height;
        const endH = startH + 1 + Math.min(desktopBodyHeight.value, desktopMaxBodyHeight);

        return {
            left: interpolate(p, [0, 0.88], [resolvedTrigger.x, desktopTargetLeft], Extrapolation.CLAMP),
            width: interpolate(p, [0, 0.88], [startW, desktopTargetWidth], Extrapolation.CLAMP),
            height: interpolate(p, [0, 1], [startH, endH]),
            borderRadius: interpolate(p, [0, 1], [Radii.sm, Radii.lg]),
            borderColor: interpolateColor(
                p,
                [0, 0.22, 0.5, 1],
                [
                    "rgba(217, 119, 36, 0)",
                    "rgba(217, 119, 36, 0.6)",
                    Colors.accentPrimary,
                    Colors.accentPrimary,
                ]
            ),
            backgroundColor: interpolateColor(
                p,
                [0, 0.22, 1],
                [Colors.bgPrimary, Colors.bgSurface, Colors.bgSurface]
            ),
        };
    });

    const desktopDividerStyle = useAnimatedStyle(() => ({
        opacity: interpolate(menuProgress.value, [0.24, 0.6], [0, 1], Extrapolation.CLAMP),
    }));

    const desktopBodyFadeStyle = useAnimatedStyle(() => ({
        opacity: interpolate(menuProgress.value, [0.3, 0.76], [0, 1], Extrapolation.CLAMP),
        transform: [
            {translateY: interpolate(menuProgress.value, [0.25, 1], [-10, 0], Extrapolation.CLAMP)},
        ],
    }));

    const mobileBackdropStyle = useAnimatedStyle(() => {
        const dragFade = interpolate(
            Math.max(0, sheetDragY.value),
            [0, 260],
            [1, 0.2],
            Extrapolation.CLAMP
        );
        return {
            opacity: menuProgress.value * dragFade,
        };
    });

    const mobileSheetStyle = useAnimatedStyle(() => {
        const closedOffset = Math.max(mobileSheetHeight.value + 40, 320);
        const baseY = (1 - menuProgress.value) * closedOffset;
        return {
            transform: [{translateY: baseY + sheetDragY.value}],
        };
    });

    const renderSectionItem = (item: SectionData, idx: number, animatedDesktop: boolean) => {
        const isCurrent = item.sectionId === section.sectionId;
        const paddedNumber = item.sectionId.padStart(2, "0");

        const content = (
            <Pressable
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

        if (animatedDesktop) {
            return (
                <StaggeredMenuItem key={item.sectionId} index={idx} progress={menuProgress}>
                    {content}
                </StaggeredMenuItem>
            );
        }

        return <View key={item.sectionId}>{content}</View>;
    };

    return (
        <View ref={hudRef} collapsable={false} style={styles.topHud}>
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

                <View style={[styles.hudCenterContainer, !isDesktop && styles.hudCenterContainerMobile]}>
                    <View
                        ref={triggerRef}
                        collapsable={false}
                        style={[
                            styles.triggerMeasureWrap,
                            !isDesktop && styles.triggerMeasureWrapMobile,
                            isDesktop && modalMounted && styles.triggerHiddenWhileMorphing,
                        ]}
                    >
                        <Pressable
                            onPress={toggleMenu}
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
                                    <Text style={styles.hudCodeText} numberOfLines={1}>
                                        {section.code}:
                                    </Text>
                                    <Text
                                        style={styles.hudSectionTitle}
                                        numberOfLines={1}
                                        ellipsizeMode="tail"
                                    >
                                        {section.title}
                                    </Text>
                                    {canNavigateSections && (
                                        <Animated.View style={[styles.desktopChevronStack, triggerChevronStyle]}>
                                            <Animated.View style={[StyleSheet.absoluteFill, chevronIdleOpacityStyle]}>
                                                <ChevronDown size={15} color={Colors.textSecondary}/>
                                            </Animated.View>
                                            <Animated.View style={chevronActiveOpacityStyle}>
                                                <ChevronDown size={15} color={Colors.accentPrimary}/>
                                            </Animated.View>
                                        </Animated.View>
                                    )}
                                </>
                            ) : (
                                <>
                                    <View style={styles.hudMobileCodeRow}>
                                        <Text style={styles.hudCodeText}>{section.code}</Text>
                                        {canNavigateSections && (
                                            <Animated.View style={triggerChevronStyle}>
                                                <ChevronDown size={13} color={Colors.accentPrimary}/>
                                            </Animated.View>
                                        )}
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
                </View>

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
                accessibilityValue={{
                    min: 1,
                    max: totalPages,
                    now: pageNumber,
                    text: `Trecho ${pageNumber} de ${totalPages}`
                }}
                style={styles.progressTrack}
            >
                <Animated.View style={[styles.progressFill, progressBarStyle]}/>
            </View>

            <Modal
                visible={modalMounted}
                transparent
                animationType="none"
                statusBarTranslucent
                onRequestClose={() => closeMenu()}
            >
                {isDesktop ? (
                    <View style={styles.modalRoot} pointerEvents="box-none">
                        <Pressable
                            style={StyleSheet.absoluteFill}
                            accessibilityRole="button"
                            accessibilityLabel="Fechar seletor de seções"
                            onPress={() => closeMenu()}
                        >
                            <Animated.View
                                pointerEvents="none"
                                style={[
                                    styles.desktopDimmedStage,
                                    {top: resolvedTrigger.hudBottom},
                                    desktopBackdropStyle,
                                ]}
                            />
                        </Pressable>

                        <Animated.View
                            pointerEvents="none"
                            style={[
                                styles.desktopMorphShadow,
                                {top: resolvedTrigger.y},
                                desktopMorphShadowStyle,
                            ]}
                        />

                        <Animated.View
                            accessibilityViewIsModal
                            style={[
                                styles.desktopMorphShell,
                                {top: resolvedTrigger.y},
                                desktopMorphShellStyle,
                            ]}
                        >
                            <Pressable
                                onPress={() => closeMenu()}
                                accessibilityRole="button"
                                accessibilityLabel={`Fechar seletor de seções. Seção atual: ${section.code} - ${section.title}`}
                                style={({hovered}: any) => [
                                    styles.desktopMorphTriggerCap,
                                    hovered && menuOpen && styles.desktopMorphTriggerCapHover,
                                ]}
                            >
                                <Text style={styles.hudCodeText} numberOfLines={1}>
                                    {section.code}:
                                </Text>
                                <Text
                                    style={styles.hudSectionTitle}
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                >
                                    {section.title}
                                </Text>
                                <Animated.View style={[styles.desktopChevronStack, triggerChevronStyle]}>
                                    <Animated.View style={[StyleSheet.absoluteFill, chevronIdleOpacityStyle]}>
                                        <ChevronDown size={15} color={Colors.textSecondary}/>
                                    </Animated.View>
                                    <Animated.View style={chevronActiveOpacityStyle}>
                                        <ChevronDown size={15} color={Colors.accentPrimary}/>
                                    </Animated.View>
                                </Animated.View>
                            </Pressable>

                            <Animated.View
                                style={[
                                    styles.desktopMorphDivider,
                                    {top: Math.max(0, resolvedTrigger.height - 2)},
                                    desktopDividerStyle,
                                ]}
                            />

                            <View
                                style={[
                                    styles.desktopMorphBodyAnchor,
                                    {top: Math.max(0, resolvedTrigger.height - 1)},
                                ]}
                            >
                                <Animated.View
                                    style={[
                                        styles.desktopMorphBodyWrap,
                                        {
                                            width: desktopTargetWidth - 2,
                                            maxHeight: desktopMaxBodyHeight,
                                        },
                                        desktopBodyFadeStyle,
                                    ]}
                                >
                                    <ScrollView
                                        style={styles.menuScroll}
                                        contentContainerStyle={styles.desktopMorphBodyContent}
                                        showsVerticalScrollIndicator={false}
                                        onContentSizeChange={(_w, h) => {
                                            const measured = Math.ceil(h);
                                            if (measured > 40) {
                                                desktopBodyHeight.set(measured);
                                            }
                                        }}
                                    >
                                        <View style={styles.desktopSubheaderRow}>
                                            <View style={styles.menuHeaderTitleRow}>
                                                <Compass size={13} color={Colors.accentPrimary}/>
                                                <Text style={styles.menuHeaderTitle}>IR PARA SEÇÃO</Text>
                                            </View>
                                            <Text style={styles.desktopEscHint}>ESC</Text>
                                        </View>

                                        <View style={styles.menuListContent}>
                                            {orderedSections.map((item, idx) =>
                                                renderSectionItem(item, idx, true)
                                            )}
                                        </View>
                                    </ScrollView>
                                </Animated.View>
                            </View>
                        </Animated.View>
                    </View>
                ) : (
                    <View style={styles.mobileModalRoot}>
                        <Pressable
                            style={StyleSheet.absoluteFill}
                            accessibilityRole="button"
                            accessibilityLabel="Fechar seletor de seções"
                            onPress={() => closeMenu()}
                        >
                            <Animated.View style={[styles.mobileBackdropFill, mobileBackdropStyle]}/>
                        </Pressable>

                        <Animated.View
                            accessibilityViewIsModal
                            onLayout={(e) => {
                                const h = e.nativeEvent.layout.height;
                                if (h > 80) {
                                    mobileSheetHeight.set(h);
                                }
                            }}
                            style={[
                                styles.menuPanel,
                                styles.menuPanelMobile,
                                {paddingBottom: Math.max(insets.bottom, Spacing.md) + Spacing.sm},
                                mobileSheetStyle,
                            ]}
                        >
                            <View style={styles.sheetDragArea} {...sheetPanResponder.panHandlers}>
                                <View style={styles.sheetDragHandle}/>

                                <View style={styles.menuHeader}>
                                    <View style={styles.menuHeaderTitleRow}>
                                        <Compass size={14} color={Colors.accentPrimary}/>
                                        <Text style={styles.menuHeaderTitle}>IR PARA SEÇÃO</Text>
                                    </View>
                                    <Pressable
                                        onPress={() => closeMenu()}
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
                            </View>

                            <ScrollView
                                style={styles.menuScroll}
                                contentContainerStyle={styles.menuListContent}
                                showsVerticalScrollIndicator={false}
                            >
                                {orderedSections.map((item, idx) =>
                                    renderSectionItem(item, idx, false)
                                )}
                            </ScrollView>
                        </Animated.View>
                    </View>
                )}
            </Modal>
        </View>
    );
}

function StaggeredMenuItem({
                               index,
                               progress,
                               children,
                           }: {
    index: number;
    progress: SharedValue<number>;
    children: React.ReactNode;
}) {
    const itemStyle = useAnimatedStyle(() => {
        const start = 0.28 + index * 0.06;
        const end = Math.min(start + 0.36, 1);
        return {
            opacity: interpolate(progress.value, [start, end], [0, 1], Extrapolation.CLAMP),
            transform: [
                {
                    translateY: interpolate(progress.value, [start, end], [8, 0], Extrapolation.CLAMP),
                },
            ],
        };
    });

    return <Animated.View style={itemStyle}>{children}</Animated.View>;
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
    triggerMeasureWrap: {
        maxWidth: "100%",
        alignSelf: "center",
    },
    triggerMeasureWrapMobile: {
        alignSelf: "stretch",
    },
    triggerHiddenWhileMorphing: {
        opacity: 0,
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
        flexShrink: 0,
        ...Platform.select({web: {whiteSpace: "nowrap" as any}}),
    },
    hudSectionTitle: {
        ...Typography.bodySmall,
        color: Colors.textPrimary,
        flexShrink: 1,
        ...Platform.select({web: {whiteSpace: "nowrap" as any}}),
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
    modalRoot: {
        flex: 1,
    },
    desktopDimmedStage: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(12, 10, 9, 0.48)",
        ...Platform.select({
            web: {backdropFilter: "blur(3px)" as any},
        }),
    },
    desktopMorphShadow: {
        position: "absolute",
        backgroundColor: Colors.bgSurface,
        ...Shadows.modal,
        ...Platform.select({
            web: {boxShadow: "0 18px 48px rgba(0, 0, 0, 0.65)" as any},
        }),
    },
    desktopMorphShell: {
        position: "absolute",
        borderWidth: 1,
        overflow: "hidden",
    },
    desktopMorphTriggerCap: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.xs + 2,
        paddingVertical: 6,
        paddingHorizontal: 12,
        backgroundColor: "transparent",
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    desktopMorphTriggerCapHover: {
        backgroundColor: Colors.bgElevated,
    },
    desktopChevronStack: {
        width: 15,
        height: 15,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
    },
    desktopMorphDivider: {
        position: "absolute",
        left: 0,
        right: 0,
        height: 1,
        backgroundColor: Colors.borderSubtle,
    },
    desktopMorphBodyAnchor: {
        position: "absolute",
        left: 0,
        right: 0,
        alignItems: "center",
    },
    desktopMorphBodyWrap: {
        alignSelf: "center",
    },
    desktopMorphBodyContent: {
        paddingHorizontal: Spacing.md,
        paddingTop: Spacing.sm + 2,
        paddingBottom: Spacing.md,
    },
    desktopSubheaderRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: Spacing.sm,
    },
    desktopEscHint: {
        ...Typography.badge,
        fontSize: 9,
        color: Colors.textMuted,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: Radii.sm - 2,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        backgroundColor: Colors.bgPrimary,
    },
    mobileModalRoot: {
        flex: 1,
        justifyContent: "flex-end",
    },
    mobileBackdropFill: {
        ...StyleSheet.absoluteFill,
        backgroundColor: Colors.bgOverlay,
    },
    menuPanel: {
        backgroundColor: Colors.bgSurface,
        borderWidth: 1,
        borderColor: Colors.borderStrong,
        ...Shadows.modal,
    },
    menuPanelMobile: {
        width: "100%",
        maxHeight: "82%",
        borderTopLeftRadius: Radii.xl,
        borderTopRightRadius: Radii.xl,
        borderBottomWidth: 0,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        paddingTop: Spacing.sm,
        paddingHorizontal: Spacing.md,
    },
    sheetDragArea: {
        width: "100%",
        ...Platform.select({
            web: {touchAction: "none" as any, userSelect: "none" as any},
        }),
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

