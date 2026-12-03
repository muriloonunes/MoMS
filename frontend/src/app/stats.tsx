import React, {useState} from "react";
import {ActivityIndicator, Platform, Pressable, StyleSheet, Text, View} from "react-native";
import {useRouter} from "expo-router";
import {ArrowLeft, RefreshCw, ServerCrash} from "lucide-react-native";
import {ScreenContainer} from "@/components/screen-container";
import {TopographicBackground} from "@/components/topographic-background";
import {Colors, Layout, Radii, Spacing, Typography} from "@/constants/theme";
import {useResponsive} from "@/hooks/use-responsive";
import {useInteractionStats} from "@/hooks/use-interaction-stats";
import {SECOES} from "@/data/museum-section";
import {GLOSSARY} from "@/data/glossary";
import {CountItem, InteractionEventType, InteractionStats} from "@/types/interaction";

const PERIODS = [
    {label: "24 horas", hours: 24},
    {label: "7 dias", hours: 24 * 7},
    {label: "30 dias", hours: 24 * 30},
] as const;

const EVENT_LABELS: Record<InteractionEventType, string> = {
    TRAIL_STARTED: "Trilhas iniciadas",
    SECTION_OPENED: "Seções abertas",
    STEP_VIEWED: "Passos visualizados",
    GLOSSARY_OPENED: "Termos do glossário abertos",
    TRAIL_COMPLETED: "Trilhas concluídas",
};

const MODE_LABELS: Record<string, string> = {
    GUIDED: "Trilha guiada",
    FREE: "Navegação livre",
    UNSPECIFIED: "Não informado",
};

function sectionLabel(key: string): string {
    const section = SECOES[key];
    return section ? `Seção ${key.padStart(2, "0")} · ${section.title}` : `Seção ${key}`;
}

function stepLabel(key: string): string {
    const [sectionId, stepId] = key.split(":");
    const step = SECOES[sectionId]?.steps.find((item) => item.id === stepId);
    const base = `Seção ${sectionId} · passo ${stepId}`;
    return step?.title ? `${base} (${step.title})` : base;
}

function glossaryLabel(key: string): string {
    const termId = key.split(":")[1] ?? key;
    return GLOSSARY[termId]?.term ?? termId;
}

export default function StatsScreen() {
    const router = useRouter();
    const {isDesktop} = useResponsive();
    const [periodHours, setPeriodHours] = useState<number>(PERIODS[1].hours);
    const stats = useInteractionStats(periodHours);

    const handleBack = () => {
        if (Platform.OS !== "web" && router.canGoBack()) {
            router.back();
        } else {
            router.replace("/");
        }
    };

    return (
        <ScreenContainer scrollable>
            <TopographicBackground/>

            <View style={styles.header}>
                <Pressable
                    onPress={handleBack}
                    accessibilityRole="button"
                    accessibilityLabel="Voltar para a página inicial do museu"
                    style={({hovered, pressed}: any) => [
                        styles.backButton,
                        hovered && styles.backButtonHover,
                        pressed && {opacity: 0.8},
                    ]}
                >
                    <ArrowLeft size={16} color={Colors.textPrimary}/>
                    <Text style={styles.backText}>Início</Text>
                </Pressable>
            </View>

            <Text accessibilityRole="header" style={[styles.title, isDesktop && styles.titleDesktop]}>
                Estatísticas do museu
            </Text>
            <Text style={styles.subtitle}>
                Resumo das visitas registradas pela API. Mostra apenas totais e rankings, nunca os eventos um a um.
            </Text>

            <View
                accessibilityRole="radiogroup"
                accessibilityLabel="Período analisado"
                style={styles.periodRow}
            >
                {PERIODS.map((period) => {
                    const selected = period.hours === periodHours;
                    return (
                        <Pressable
                            key={period.hours}
                            onPress={() => setPeriodHours(period.hours)}
                            accessibilityRole="radio"
                            accessibilityState={{selected}}
                            accessibilityLabel={`Últimas ${period.label}`}
                            style={({hovered, pressed}: any) => [
                                styles.periodChip,
                                selected && styles.periodChipSelected,
                                hovered && !selected && styles.periodChipHover,
                                pressed && {opacity: 0.85},
                            ]}
                        >
                            <Text style={[styles.periodText, selected && styles.periodTextSelected]}>
                                {period.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            {stats.status === "loading" && (
                <View style={styles.stateBox} accessibilityLiveRegion="polite">
                    <ActivityIndicator color={Colors.accentPrimary}/>
                    <Text style={styles.stateText}>Carregando estatísticas…</Text>
                </View>
            )}

            {stats.status === "error" && (
                <View style={styles.stateBox} accessibilityRole="alert">
                    <ServerCrash size={28} color={Colors.statusDanger}/>
                    <Text style={styles.stateTitle}>Não foi possível carregar</Text>
                    <Text style={styles.stateText}>{stats.message}</Text>
                    <Pressable
                        onPress={stats.reload}
                        accessibilityRole="button"
                        accessibilityLabel="Tentar carregar as estatísticas novamente"
                        style={({hovered, pressed}: any) => [
                            styles.retryButton,
                            hovered && styles.retryButtonHover,
                            pressed && {opacity: 0.85},
                        ]}
                    >
                        <RefreshCw size={16} color={Colors.textInverse}/>
                        <Text style={styles.retryText}>Tentar de novo</Text>
                    </Pressable>
                </View>
            )}

            {stats.status === "success" && stats.data.totalEvents === 0 && (
                <View style={styles.stateBox}>
                    <Text style={styles.stateTitle}>Nenhuma interação neste período</Text>
                    <Text style={styles.stateText}>
                        Navegue pelo museu e volte aqui para ver os números aparecerem.
                    </Text>
                </View>
            )}

            {stats.status === "success" && stats.data.totalEvents > 0 && (
                <StatsContent data={stats.data} isDesktop={isDesktop}/>
            )}
        </ScreenContainer>
    );
}

function StatsContent({data, isDesktop}: { data: InteractionStats; isDesktop: boolean }) {
    const eventRows: CountItem[] = (Object.keys(EVENT_LABELS) as InteractionEventType[]).map((type) => ({
        key: EVENT_LABELS[type],
        count: data.eventsByType[type] ?? 0,
    }));
    const modeRows: CountItem[] = Object.entries(data.eventsByNavigationMode)
        .filter(([key, count]) => key !== "UNSPECIFIED" || count > 0)
        .map(([key, count]) => ({key: MODE_LABELS[key] ?? key, count}));

    return (
        <View>
            <View style={styles.kpiRow}>
                <KpiCard label="Eventos" value={data.totalEvents}/>
                <KpiCard label="Visitas (sessões)" value={data.distinctSessions}/>
                <KpiCard label="Trilhas concluídas" value={data.eventsByType.TRAIL_COMPLETED ?? 0}/>
            </View>

            <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
                <RankingCard title="Eventos por tipo" rows={eventRows}/>
                <RankingCard title="Como o visitante navega" rows={modeRows}/>
                <RankingCard
                    title="Seções mais abertas"
                    rows={data.sectionsOpened.map((item) => ({...item, key: sectionLabel(item.key)}))}
                    emptyText="Nenhuma seção aberta"
                />
                <RankingCard
                    title="Passos mais vistos"
                    rows={data.topSteps.map((item) => ({...item, key: stepLabel(item.key)}))}
                    emptyText="Nenhum passo visualizado"
                />
                <RankingCard
                    title="Termos do glossário mais abertos"
                    rows={data.topGlossaryTerms.map((item) => ({...item, key: glossaryLabel(item.key)}))}
                    emptyText="Nenhum termo aberto"
                />
            </View>
        </View>
    );
}

function KpiCard({label, value}: { label: string; value: number }) {
    return (
        <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.kpiCard}>
            <Text style={styles.kpiValue}>{value.toLocaleString("pt-BR")}</Text>
            <Text style={styles.kpiLabel}>{label}</Text>
        </View>
    );
}

function RankingCard({title, rows, emptyText = "Sem dados"}: {
    title: string;
    rows: CountItem[];
    emptyText?: string;
}) {
    const max = Math.max(1, ...rows.map((row) => row.count));

    return (
        <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.cardTitle}>{title}</Text>
            {rows.length === 0 && <Text style={styles.stateText}>{emptyText}</Text>}
            {rows.map((row) => (
                <View
                    key={row.key}
                    accessible
                    accessibilityLabel={`${row.key}: ${row.count}`}
                    style={styles.barRow}
                >
                    <View style={styles.barLabelRow}>
                        <Text style={styles.barLabel} numberOfLines={2}>{row.key}</Text>
                        <Text style={styles.barValue}>{row.count.toLocaleString("pt-BR")}</Text>
                    </View>
                    <View style={styles.barTrack}>
                        <View style={[styles.barFill, {width: `${(row.count / max) * 100}%`}]}/>
                    </View>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: Spacing.lg,
    },
    backButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xs + 2,
        minHeight: Layout.minTouchTarget,
        paddingHorizontal: Spacing.md,
        borderRadius: Radii.sm,
        backgroundColor: Colors.bgSurface,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    backButtonHover: {borderColor: Colors.accentPrimary},
    backText: {...Typography.bodySmall, color: Colors.textPrimary},
    title: {
        ...Typography.h1,
        color: Colors.textPrimary,
    },
    titleDesktop: {fontSize: 36, lineHeight: 42},
    subtitle: {
        ...Typography.body,
        color: Colors.textSecondary,
        marginTop: Spacing.xs,
        marginBottom: Spacing.lg,
        maxWidth: 640,
    },
    periodRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: Spacing.sm,
        marginBottom: Spacing.lg,
    },
    periodChip: {
        minHeight: Layout.minTouchTarget,
        paddingHorizontal: Spacing.md,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: Radii.full,
        borderWidth: 1,
        borderColor: Colors.borderStrong,
        backgroundColor: Colors.bgSurface,
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    periodChipHover: {borderColor: Colors.accentPrimary},
    periodChipSelected: {
        backgroundColor: Colors.accentPrimary,
        borderColor: Colors.accentPrimary,
    },
    periodText: {...Typography.bodySmall, color: Colors.textPrimary},
    periodTextSelected: {color: Colors.textInverse, fontFamily: Typography.bodySemiBold.fontFamily},
    stateBox: {
        alignItems: "center",
        gap: Spacing.sm,
        padding: Spacing.xl,
        borderRadius: Radii.lg,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        backgroundColor: Colors.bgSurface,
    },
    stateTitle: {...Typography.h3, color: Colors.textPrimary, textAlign: "center"},
    stateText: {...Typography.bodySmall, color: Colors.textSecondary, textAlign: "center"},
    retryButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        minHeight: Layout.minTouchTarget,
        marginTop: Spacing.sm,
        paddingHorizontal: Spacing.lg,
        borderRadius: Radii.md,
        backgroundColor: Colors.accentPrimary,
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    retryButtonHover: {backgroundColor: Colors.accentPrimaryHover},
    retryText: {...Typography.bodySemiBold, color: Colors.textInverse},
    kpiRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: Spacing.md,
        marginBottom: Spacing.md,
    },
    kpiCard: {
        flexGrow: 1,
        flexBasis: 150,
        padding: Spacing.md,
        borderRadius: Radii.lg,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        backgroundColor: Colors.bgSurface,
    },
    kpiValue: {...Typography.h1, color: Colors.accentPrimary},
    kpiLabel: {...Typography.bodySmall, color: Colors.textSecondary},
    grid: {gap: Spacing.md},
    gridDesktop: {flexDirection: "row", flexWrap: "wrap"},
    card: {
        flexGrow: 1,
        flexBasis: 320,
        padding: Spacing.md,
        borderRadius: Radii.lg,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        backgroundColor: Colors.bgSurface,
        gap: Spacing.md,
    },
    cardTitle: {...Typography.h3, color: Colors.textPrimary},
    barRow: {gap: 6},
    barLabelRow: {flexDirection: "row", justifyContent: "space-between", gap: Spacing.md},
    barLabel: {...Typography.bodySmall, color: Colors.textPrimary, flex: 1},
    barValue: {...Typography.bodySmall, color: Colors.textSecondary},
    barTrack: {
        height: 6,
        borderRadius: Radii.full,
        backgroundColor: Colors.borderSubtle,
        overflow: "hidden",
    },
    barFill: {
        height: "100%",
        borderRadius: Radii.full,
        backgroundColor: Colors.accentPrimary,
    },
});
