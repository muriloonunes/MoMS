import {Platform, StyleSheet, Text, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {WifiOff} from "lucide-react-native";
import {Colors, Radii, Spacing, Typography} from "@/constants/theme";
import {useTrackerStatus} from "@/hooks/use-interactions";

/**
 * Aviso discreto exibido apenas quando o app não consegue enviar as interações à API.
 * Não bloqueia a navegação: o museu segue funcionando e os eventos são reenviados quando a conexão volta.
 */
export function ConnectionNotice() {
    const status = useTrackerStatus();
    const insets = useSafeAreaInsets();

    if (status === "ok") return null;

    const message = status === "retrying"
        ? "Reconectando ao servidor…"
        : "Sem conexão com o servidor. Sua visita continua e será sincronizada quando a conexão voltar.";

    return (
        <View
            pointerEvents="none"
            style={[styles.wrapper, {bottom: Spacing.md + insets.bottom}]}
        >
            <View
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={styles.pill}
            >
                <WifiOff size={14} color={Colors.textSecondary}/>
                <Text style={styles.text}>{message}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: "absolute",
        left: 0,
        right: 0,
        alignItems: "center",
        paddingHorizontal: Spacing.md,
        zIndex: 1000,
    },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        maxWidth: 520,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.md,
        borderRadius: Radii.full,
        backgroundColor: Colors.bgElevated,
        borderWidth: 1,
        borderColor: Colors.borderStrong,
        ...Platform.select({web: {boxShadow: "0 4px 16px rgba(0,0,0,0.4)" as any}}),
    },
    text: {
        ...Typography.bodySmall,
        color: Colors.textSecondary,
        flexShrink: 1,
    },
});
