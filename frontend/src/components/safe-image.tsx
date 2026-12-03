import React, {useState} from "react";
import {ActivityIndicator, ImageSourcePropType, StyleSheet, Text, View} from "react-native";
import {Image} from "expo-image";
import {ImageIcon} from "lucide-react-native";
import {Colors, Spacing, Typography} from "@/constants/theme";

type ImageSource = ImageSourcePropType | { uri: string };

/**
 * Imagem com tratamento de carregamento e de erro.
 *
 * - Enquanto a imagem baixa, exibe um indicador de carregamento (`variant="content"`).
 * - Se o download falhar (host fora do ar, hotlink bloqueado, URL expirada), mostra um aviso
 *   "Imagem indisponível" no lugar de um espaço vazio.
 * - `alt` é a descrição lida por leitores de tela. Sem `alt`, a imagem é tratada como decorativa
 *   e ignorada pela tecnologia assistiva.
 * - `variant="backdrop"` (capas e fundos desfocados) não mostra indicador nem texto de erro, para não
 *   competir com o texto sobreposto; em caso de falha apenas deixa o fundo do app aparecer.
 *
 * Deve ser usado dentro de um contêiner que já delimita a área da imagem, pois o indicador e o aviso de
 * erro preenchem esse contêiner (`StyleSheet.absoluteFill`).
 */
export function SafeImage({
                              source,
                              style,
                              contentFit,
                              alt,
                              blurRadius,
                              variant = "content",
                              onLoad,
                          }: {
    source: ImageSource;
    style: any;
    contentFit: "cover" | "contain";
    alt?: string;
    blurRadius?: number;
    variant?: "content" | "backdrop";
    onLoad?: (event: any) => void;
}) {
    // Estados guardados por fonte: ao trocar a imagem, o estado anterior deixa de valer sem precisar de efeito.
    const sourceKey = JSON.stringify(source);
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const [failedKey, setFailedKey] = useState<string | null>(null);

    const failed = failedKey === sourceKey;
    const loading = loadedKey !== sourceKey && !failed;
    const isContent = variant === "content";

    if (failed) {
        if (!isContent) return null;

        return (
            <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={alt ? `Imagem indisponível: ${alt}` : "Imagem indisponível"}
                style={[StyleSheet.absoluteFill, styles.centered]}
            >
                <ImageIcon size={32} color={Colors.textMuted}/>
                <Text style={styles.errorText}>Imagem indisponível</Text>
            </View>
        );
    }

    return (
        <>
            <Image
                source={source as any}
                style={style}
                contentFit={contentFit}
                blurRadius={blurRadius}
                alt={alt}
                accessible={Boolean(alt)}
                onLoad={(event) => {
                    setLoadedKey(sourceKey);
                    onLoad?.(event);
                }}
                onError={() => setFailedKey(sourceKey)}
            />
            {isContent && loading && (
                <View
                    pointerEvents="none"
                    accessibilityLabel="Carregando imagem"
                    style={[StyleSheet.absoluteFill, styles.centered]}
                >
                    <ActivityIndicator color={Colors.accentPrimary}/>
                </View>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    centered: {
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.sm,
    },
    errorText: {
        ...Typography.bodySmall,
        color: Colors.textSecondary,
    },
});
