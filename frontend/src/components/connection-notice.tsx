import React, {useCallback, useEffect, useMemo, useState} from "react";
import {PanResponder, Platform, Pressable, StyleSheet, Text, View} from "react-native";
import Animated, {
    FadeInDown,
    FadeOutDown,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {WifiOff, X} from "lucide-react-native";
import {Colors, Radii, Shadows, Spacing, Typography} from "@/constants/theme";
import {useOfflineEpisode, useTrackerStatus} from "@/hooks/use-interactions";

/** Tempo até o aviso sumir automaticamente sem atrapalhar a leitura. */
const AUTO_DISMISS_MS = 6000;

/**
 * Toast em pílula exibido na base da tela quando não há conexão com o servidor.
 *
 * - Dispara imediatamente ao entrar em `offline` (1ª falha de envio de telemetria);
 * - Some automaticamente após {@link AUTO_DISMISS_MS} ms;
 * - Pode ser dispensado a qualquer momento por gesto (arrastando para baixo ou para os lados,
 *   como um toast/snackbar nativo do Android) ou tocando no botão `X`;
 * - Só reaparece se a conexão se restabelecer (`ok`) e voltar a cair novamente.
 */
export function ConnectionNotice() {
    const status = useTrackerStatus();
    const offlineEpisode = useOfflineEpisode();
    const insets = useSafeAreaInsets();
    const [dismissedEpisode, setDismissedEpisode] = useState(-1);

    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const dragOpacity = useSharedValue(1);

    const isVisible = status === "offline" && dismissedEpisode !== offlineEpisode;

    const dismiss = useCallback(() => {
        setDismissedEpisode(offlineEpisode);
    }, [offlineEpisode]);

    // Reseta posição/opacidade sempre que um novo aviso aparece e agenda o auto-dismiss
    useEffect(() => {
        if (!isVisible) return;

        translateX.set(0);
        translateY.set(0);
        dragOpacity.set(1);

        const timer = setTimeout(dismiss, AUTO_DISMISS_MS);

        return () => clearTimeout(timer);
    }, [isVisible, dismiss, translateX, translateY, dragOpacity]);

    // Suporta gesto de arrastar para baixo ou para os lados para dispensar o toast
    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponder: (_evt, gesture) =>
                    Math.abs(gesture.dx) > 6 || gesture.dy > 6,
                onPanResponderMove: (_evt, gesture) => {
                    if (Math.abs(gesture.dx) >= Math.max(0, gesture.dy)) {
                        translateX.set(gesture.dx);
                        translateY.set(0);
                        dragOpacity.set(Math.max(0.2, 1 - Math.abs(gesture.dx) / 140));
                    } else if (gesture.dy > 0) {
                        translateX.set(0);
                        translateY.set(gesture.dy);
                        dragOpacity.set(Math.max(0.2, 1 - gesture.dy / 90));
                    }
                },
                onPanResponderRelease: (_evt, gesture) => {
                    const swipedHorizontally = Math.abs(gesture.dx) > 60 || Math.abs(gesture.vx) > 0.45;
                    const swipedDown = gesture.dy > 32 || gesture.vy > 0.45;

                    if (swipedHorizontally) {
                        const targetX = gesture.dx >= 0 ? 220 : -220;
                        translateX.set(withTiming(targetX, {duration: 160}));
                        dragOpacity.set(withTiming(0, {duration: 160}));
                        setTimeout(dismiss, 160);
                        return;
                    }

                    if (swipedDown) {
                        translateY.set(withTiming(80, {duration: 160}));
                        dragOpacity.set(withTiming(0, {duration: 160}));
                        setTimeout(dismiss, 160);
                        return;
                    }

                    translateX.set(withSpring(0, {damping: 18, stiffness: 220}));
                    translateY.set(withSpring(0, {damping: 18, stiffness: 220}));
                    dragOpacity.set(withTiming(1, {duration: 140}));
                },
                onPanResponderTerminate: () => {
                    translateX.set(withSpring(0, {damping: 18, stiffness: 220}));
                    translateY.set(withSpring(0, {damping: 18, stiffness: 220}));
                    dragOpacity.set(withTiming(1, {duration: 140}));
                },
            }),
        [dismiss, translateX, translateY, dragOpacity]
    );

    const dragStyle = useAnimatedStyle(() => ({
        opacity: dragOpacity.value,
        transform: [
            {translateX: translateX.value},
            {translateY: translateY.value},
        ],
    }));

    if (!isVisible) return null;

    return (
        <View
            pointerEvents="box-none"
            style={[styles.wrapper, {bottom: Spacing.md + insets.bottom}]}
        >
            <Animated.View
                entering={FadeInDown.duration(220)}
                exiting={FadeOutDown.duration(180)}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={[styles.pill, dragStyle]}
                {...panResponder.panHandlers}
            >
                <WifiOff size={15} color={Colors.accentPrimary}/>
                <Text style={styles.text}>
                    Sem conexão com o servidor. Sua visita continua.
                </Text>
                <Pressable
                    onPress={dismiss}
                    accessibilityRole="button"
                    accessibilityLabel="Fechar aviso de conexão"
                    hitSlop={8}
                    style={({hovered, pressed}: any) => [
                        styles.closeButton,
                        hovered && styles.closeButtonHover,
                        pressed && {opacity: 0.75},
                    ]}
                >
                    <X size={14} color={Colors.textSecondary}/>
                </Pressable>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: "absolute",
        left: Spacing.md,
        right: Spacing.md,
        alignItems: "center",
        zIndex: 1000,
    },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        maxWidth: "100%",
        paddingVertical: 10,
        paddingLeft: Spacing.md,
        paddingRight: Spacing.sm + 2,
        borderRadius: Radii.full,
        backgroundColor: Colors.bgElevated,
        borderWidth: 1,
        borderColor: Colors.borderStrong,
        ...Shadows.card,
        ...Platform.select({
            web: {
                boxShadow: "0 6px 20px rgba(0,0,0,0.45)" as any,
                userSelect: "none" as any,
                touchAction: "none" as any,
            },
        }),
    },
    text: {
        ...Typography.bodySmall,
        color: Colors.textPrimary,
        flexShrink: 1,
    },
    closeButton: {
        width: 28,
        height: 28,
        borderRadius: Radii.full,
        alignItems: "center",
        justifyContent: "center",
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    closeButtonHover: {
        backgroundColor: Colors.bgSurface,
    },
});
