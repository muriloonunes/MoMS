import React, {useEffect, useState} from "react";
import {
    ActivityIndicator,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import {useRouter} from "expo-router";
import {Activity, ArrowLeft, BarChart3, Compass, Home, RefreshCw, ServerCrash, Users} from "lucide-react-native";
import Animated, {
    cancelAnimation,
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import {ScreenContainer} from "@/components/screen-container";
import {TopographicBackground} from "@/components/topographic-background";
import {Colors, Fonts, Layout, Radii, Spacing, Typography} from "@/constants/theme";
import {useResponsive} from "@/hooks/use-responsive";
import {useInteractionStats} from "@/hooks/use-interaction-stats";
import {SECOES} from "@/data/museum-section";
import {GLOSSARY} from "@/data/glossary";
import {InteractionEventType, InteractionStats} from "@/types/interaction";

const PERIODS = [
    {label: "24 horas", accessibilityLabel: "Últimas 24 horas", hours: 24},
    {label: "7 dias", accessibilityLabel: "Últimos 7 dias", hours: 24 * 7},
    {label: "30 dias", accessibilityLabel: "Últimos 30 dias", hours: 24 * 30},
] as const;

const EVENT_ORDER: InteractionEventType[] = [
    "SECTION_OPENED",
    "STEP_VIEWED",
    "GLOSSARY_OPENED",
    "TRAIL_STARTED",
    "TRAIL_COMPLETED",
];

const EVENT_LABELS: Record<InteractionEventType, string> = {
    SECTION_OPENED: "Eras abertas",
    STEP_VIEWED: "Trechos lidos",
    GLOSSARY_OPENED: "Consultas ao glossário",
    TRAIL_STARTED: "Trilhas guiadas iniciadas",
    TRAIL_COMPLETED: "Trilhas concluídas",
};

const MODE_LABELS: Record<string, string> = {
    GUIDED: "Trilha guiada",
    FREE: "Exploração livre",
    UNSPECIFIED: "Acesso direto",
};

interface RankingRowItem {
    id: string;
    label: string;
    meta?: string;
    count: number;
}

function buildSectionRow(key: string, count: number): RankingRowItem {
    const section = SECOES[key];
    if (!section) {
        return {id: key, label: `Seção ${key.padStart(2, "0")}`, count};
    }
    return {
        id: key,
        label: section.title,
        meta: `${section.code} · ${section.period}`,
        count,
    };
}

function buildStepRow(key: string, count: number): RankingRowItem {
    const [sectionId, stepId] = key.split(":");
    const section = SECOES[sectionId];
    const step = section?.steps.find((item) => item.id === stepId);
    const paddedSection = sectionId ? sectionId.padStart(2, "0") : "";

    if (step?.title) {
        return {
            id: key,
            label: step.title,
            meta: section ? `${section.code} · Trecho ${stepId}` : `Seção ${paddedSection} · Trecho ${stepId}`,
            count,
        };
    }

    return {
        id: key,
        label: section ? `${section.title} — Trecho ${stepId}` : `Seção ${paddedSection} · Trecho ${stepId}`,
        meta: section ? `${section.code} · ${step?.year ?? section.period}` : undefined,
        count,
    };
}

function buildGlossaryRow(key: string, count: number): RankingRowItem {
    const separatorIndex = key.indexOf(":");
    if (separatorIndex === -1) {
        return {
            id: key,
            label: GLOSSARY[key]?.term ?? key,
            count,
        };
    }

    const sectionId = key.slice(0, separatorIndex);
    const termId = key.slice(separatorIndex + 1);
    const term = GLOSSARY[termId]?.term ?? termId;
    const section = SECOES[sectionId];

    return {
        id: key,
        label: term,
        meta: section ? `${section.code} · ${section.title}` : `Seção ${sectionId.padStart(2, "0")}`,
        count,
    };
}

export default function StatsScreen() {
    const router = useRouter();
    const {isDesktop, isTablet} = useResponsive();
    const [periodHours, setPeriodHours] = useState<number>(PERIODS[1].hours);
    const [pullRefreshOrigin, setPullRefreshOrigin] = useState(false);
    const stats = useInteractionStats(periodHours);

    const isPullRefreshing = pullRefreshOrigin && stats.isRefreshing;

    const handleBack = () => {
        if (Platform.OS !== "web" && router.canGoBack()) {
            router.back();
        } else {
            router.replace("/");
        }
    };

    const handleManualRefresh = () => {
        setPullRefreshOrigin(false);
        stats.reload();
    };

    const handlePullRefresh = () => {
        setPullRefreshOrigin(true);
        stats.reload();
    };

    const handleSelectPeriod = (hours: number) => {
        setPullRefreshOrigin(false);
        setPeriodHours(hours);
    };

    return (
        <ScreenContainer fullBleed scrollable={false}>
            <TopographicBackground rotated/>

            {!isDesktop && (
                <View style={styles.mobileAppBar}>
                    <View
                        style={[
                            styles.mobileAppBarInner,
                            isTablet && styles.contentTablet,
                        ]}
                    >
                        <Pressable
                            onPress={handleBack}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel="Voltar para a página inicial do museu"
                            style={({hovered, pressed}: any) => [
                                styles.mobileIconButton,
                                (hovered || pressed) && styles.mobileIconButtonActive,
                            ]}
                        >
                            {({hovered}: any) => (
                                <ArrowLeft
                                    size={20}
                                    color={hovered ? Colors.accentPrimary : Colors.textPrimary}
                                />
                            )}
                        </Pressable>

                        <Text
                            accessibilityRole="header"
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            style={styles.mobileAppBarTitle}
                        >
                            Estatísticas do Museu
                        </Text>

                        {stats.status === "success" && (
                            <Pressable
                                onPress={handleManualRefresh}
                                disabled={stats.isRefreshing}
                                hitSlop={8}
                                accessibilityRole="button"
                                accessibilityLabel="Atualizar registros de visitação"
                                accessibilityState={{
                                    busy: stats.isRefreshing,
                                    disabled: stats.isRefreshing,
                                }}
                                style={({hovered, pressed}: any) => [
                                    styles.mobileIconButton,
                                    !stats.isRefreshing &&
                                        (hovered || pressed) &&
                                        styles.mobileIconButtonActive,
                                ]}
                            >
                                {({hovered}: any) => (
                                    <SpinningRefreshIcon
                                        size={18}
                                        spinning={stats.isRefreshing && !isPullRefreshing}
                                        color={
                                            stats.isRefreshing || hovered
                                                ? Colors.accentPrimary
                                                : Colors.textSecondary
                                        }
                                    />
                                )}
                            </Pressable>
                        )}
                    </View>
                </View>
            )}

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={[
                    styles.scrollContent,
                    isDesktop && styles.scrollContentDesktop,
                ]}
                showsVerticalScrollIndicator={isDesktop}
                refreshControl={
                    !isDesktop && Platform.OS !== "web" && stats.status === "success" ? (
                        <RefreshControl
                            refreshing={isPullRefreshing}
                            onRefresh={handlePullRefresh}
                            tintColor={Colors.accentPrimary}
                            colors={[Colors.accentPrimary]}
                            progressBackgroundColor={Colors.bgElevated}
                        />
                    ) : undefined
                }
            >
                <View style={[styles.content, isTablet && !isDesktop && styles.contentTablet]}>
                    {isDesktop && (
                        <View style={styles.topBar}>
                            <Pressable
                                onPress={handleBack}
                                hitSlop={6}
                                accessibilityRole="button"
                                accessibilityLabel="Voltar para a página inicial do museu"
                                style={({hovered, pressed}: any) => [
                                    styles.topBarButton,
                                    hovered && styles.topBarButtonHover,
                                    pressed && {opacity: 0.8},
                                ]}
                            >
                                {({hovered}: any) => (
                                    <>
                                        <Home
                                            size={15}
                                            color={hovered ? Colors.accentPrimary : Colors.textPrimary}
                                        />
                                        <Text style={styles.topBarButtonText}>Início</Text>
                                    </>
                                )}
                            </Pressable>

                            {stats.status === "success" && (
                                <Pressable
                                    onPress={handleManualRefresh}
                                    disabled={stats.isRefreshing}
                                    hitSlop={6}
                                    accessibilityRole="button"
                                    accessibilityLabel="Atualizar registros de visitação"
                                    accessibilityState={{
                                        busy: stats.isRefreshing,
                                        disabled: stats.isRefreshing,
                                    }}
                                    style={({hovered, pressed}: any) => [
                                        styles.topBarButton,
                                        hovered && !stats.isRefreshing && styles.topBarButtonHover,
                                        pressed && !stats.isRefreshing && {opacity: 0.8},
                                    ]}
                                >
                                    {({hovered}: any) => (
                                        <>
                                            <SpinningRefreshIcon
                                                spinning={stats.isRefreshing}
                                                color={
                                                    stats.isRefreshing || hovered
                                                        ? Colors.accentPrimary
                                                        : Colors.textSecondary
                                                }
                                            />
                                            <Text style={styles.topBarSecondaryText}>Atualizar</Text>
                                        </>
                                    )}
                                </Pressable>
                            )}
                        </View>
                    )}

                    <View style={[styles.heroRow, isDesktop && styles.heroRowDesktop]}>
                        <View style={styles.heroTextBlock}>
                            {isDesktop && (
                                <Text
                                    accessibilityRole="header"
                                    style={[styles.title, styles.titleDesktop]}
                                >
                                    Estatísticas do Museu
                                </Text>
                            )}
                            <Text style={[styles.subtitle, !isDesktop && styles.subtitleMobile]}>
                                Um retrato de como o público percorre o acervo: quais eras mais
                                despertam curiosidade, os trechos mais lidos e os termos mais
                                consultados no glossário.
                            </Text>
                        </View>

                        <View
                            accessibilityRole="radiogroup"
                            accessibilityLabel="Período analisado"
                            style={[styles.periodTrack, !isDesktop && styles.periodTrackFull]}
                        >
                            {PERIODS.map((period) => {
                                const selected = period.hours === periodHours;
                                return (
                                    <Pressable
                                        key={period.hours}
                                        onPress={() => handleSelectPeriod(period.hours)}
                                        accessibilityRole="radio"
                                        accessibilityState={{selected}}
                                        accessibilityLabel={period.accessibilityLabel}
                                        style={({hovered, pressed}: any) => [
                                            styles.periodSegment,
                                            !isDesktop && styles.periodSegmentFlex,
                                            selected && styles.periodSegmentSelected,
                                            hovered && !selected && styles.periodSegmentHover,
                                            pressed && {opacity: 0.85},
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.periodText,
                                                selected && styles.periodTextSelected,
                                            ]}
                                        >
                                            {period.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>

                    <View style={styles.sectionDivider}/>

                    {stats.status === "loading" && (
                        <View style={styles.stateBox} accessibilityLiveRegion="polite">
                            <ActivityIndicator color={Colors.accentPrimary}/>
                            <Text style={styles.stateText}>
                                Consultando os registros de visitação…
                            </Text>
                        </View>
                    )}

                    {stats.status === "error" && (
                        <View style={styles.stateBox} accessibilityRole="alert">
                            <View style={styles.stateIconBox}>
                                <ServerCrash size={24} color={Colors.statusDanger}/>
                            </View>
                            <Text style={styles.stateTitle}>
                                Registros indisponíveis no momento
                            </Text>
                            <Text style={styles.stateText}>{stats.message}</Text>
                            <Pressable
                                onPress={stats.reload}
                                accessibilityRole="button"
                                accessibilityLabel="Tentar carregar os registros de visitação novamente"
                                style={({hovered, pressed}: any) => [
                                    styles.retryButton,
                                    hovered && styles.retryButtonHover,
                                    pressed && {opacity: 0.85},
                                ]}
                            >
                                <RefreshCw size={15} color={Colors.textInverse}/>
                                <Text style={styles.retryText}>Tentar novamente</Text>
                            </Pressable>
                        </View>
                    )}

                    {stats.status === "success" && stats.data.totalEvents === 0 && (
                        <View style={styles.stateBox}>
                            <View style={styles.stateIconBox}>
                                <BarChart3 size={24} color={Colors.accentPrimary}/>
                            </View>
                            <Text style={styles.stateTitle}>
                                Nenhuma visita registrada neste período
                            </Text>
                            <Text style={styles.stateText}>
                                Ainda não houve movimentação nesse intervalo. Amplie o período acima
                                ou passeie pelas eras do acervo.
                            </Text>
                        </View>
                    )}

                    {stats.status === "success" && stats.data.totalEvents > 0 && (
                        <StatsContent data={stats.data} isDesktop={isDesktop}/>
                    )}
                </View>
            </ScrollView>
        </ScreenContainer>
    );
}

function StatsContent({data, isDesktop}: { data: InteractionStats; isDesktop: boolean }) {
    const eventRows: RankingRowItem[] = EVENT_ORDER.map((type) => ({
        id: type,
        label: EVENT_LABELS[type],
        count: data.eventsByType[type] ?? 0,
    }));

    const modeRows: RankingRowItem[] = Object.entries(data.sessionsByNavigationMode ?? {})
        .filter(([key, count]) => key !== "UNSPECIFIED" || count > 0)
        .map(([key, count]) => ({
            id: key,
            label: MODE_LABELS[key] ?? key,
            count,
        }))
        .sort((a, b) => b.count - a.count);

    const sectionRows = data.sectionsOpened.map((item) => buildSectionRow(item.key, item.count));
    const stepRows = data.topSteps.map((item) => buildStepRow(item.key, item.count));
    const glossaryRows = data.topGlossaryTerms.map((item) => buildGlossaryRow(item.key, item.count));

    return (
        <View style={styles.statsStack}>
            <View style={styles.kpiRow}>
                <KpiCard
                    kicker="VISITAS"
                    subtitle="Sessões no museu"
                    value={data.distinctSessions}
                    icon={<Users size={16} color={Colors.accentPrimary}/>}
                />
                <KpiCard
                    kicker="INTERAÇÕES"
                    subtitle="Registros de leitura"
                    value={data.totalEvents}
                    icon={<Activity size={16} color={Colors.accentPrimary}/>}
                />
                <KpiCard
                    kicker="TRILHAS CONCLUÍDAS"
                    subtitle="Percursos completos"
                    value={data.eventsByType.TRAIL_COMPLETED ?? 0}
                    icon={<Compass size={16} color={Colors.accentPrimary}/>}
                />
            </View>

            <NavigationModesCard rows={modeRows} isDesktop={isDesktop}/>

            <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
                <RankingCard
                    kicker="SEÇÕES"
                    title="Eras mais visitadas"
                    rows={sectionRows}
                    emptyText="Nenhuma era visitada neste período."
                    isDesktop={isDesktop}
                />
                <RankingCard
                    kicker="MOVIMENTO"
                    title="Atividades no acervo"
                    rows={eventRows}
                    emptyText="Nenhuma atividade registrada neste período."
                    isDesktop={isDesktop}
                />
                <RankingCard
                    kicker="EXPOSIÇÃO"
                    title="Trechos mais lidos"
                    rows={stepRows}
                    emptyText="Nenhum trecho lido neste período."
                    isDesktop={isDesktop}
                />
                <RankingCard
                    kicker="GLOSSÁRIO"
                    title="Termos mais consultados"
                    rows={glossaryRows}
                    emptyText="Nenhum termo consultado neste período."
                    isDesktop={isDesktop}
                />
            </View>
        </View>
    );
}

function KpiCard({
                     kicker,
                     subtitle,
                     value,
                     icon,
                 }: {
    kicker: string;
    subtitle: string;
    value: number;
    icon: React.ReactNode;
}) {
    return (
        <View
            accessible
            accessibilityLabel={`${kicker}: ${value.toLocaleString("pt-BR")}, ${subtitle}`}
            style={styles.kpiCard}
        >
            <View style={styles.kpiHeader}>
                <Text style={styles.kpiKicker}>{kicker}</Text>
                <View style={styles.kpiIconBox}>{icon}</View>
            </View>
            <Text style={styles.kpiValue}>{value.toLocaleString("pt-BR")}</Text>
            <Text style={styles.kpiSubtitle}>{subtitle}</Text>
        </View>
    );
}

function NavigationModesCard({rows, isDesktop}: { rows: RankingRowItem[]; isDesktop: boolean }) {
    const total = rows.reduce((sum, row) => sum + row.count, 0);

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.cardKicker}>PERCURSO</Text>
                <Text accessibilityRole="header" style={styles.cardTitle}>
                    Modos de navegação
                </Text>
            </View>

            <View style={styles.cardDivider}/>

            {rows.length === 0 ? (
                <Text style={styles.emptyCardText}>
                    Sem registros de navegação neste período.
                </Text>
            ) : (
                <View style={[styles.modeList, isDesktop && styles.modeListDesktop]}>
                    {rows.map((row) => {
                        const percentage = total > 0 ? Math.round((row.count / total) * 100) : 0;
                        return (
                            <View
                                key={row.id}
                                accessible
                                accessibilityLabel={`${row.label}: ${row.count} (${percentage}%)`}
                                style={[styles.modeItem, isDesktop && styles.modeItemDesktop]}
                            >
                                <View style={styles.barLabelRow}>
                                    <Text style={styles.barLabel}>{row.label}</Text>
                                    <View style={styles.modeValueGroup}>
                                        <Text style={styles.barValue}>
                                            {row.count.toLocaleString("pt-BR")}
                                        </Text>
                                        <Text style={styles.modePercent}>{percentage}%</Text>
                                    </View>
                                </View>
                                <View style={styles.barTrack}>
                                    <View style={[styles.barFill, {width: `${percentage}%`}]}/>
                                </View>
                            </View>
                        );
                    })}
                </View>
            )}
        </View>
    );
}

function RankingCard({
                         kicker,
                         title,
                         rows,
                         emptyText = "Sem registros neste período.",
                         isDesktop = false,
                     }: {
    kicker: string;
    title: string;
    rows: RankingRowItem[];
    emptyText?: string;
    isDesktop?: boolean;
}) {
    const max = Math.max(1, ...rows.map((row) => row.count));

    return (
        <View style={[styles.card, isDesktop && styles.gridCardDesktop]}>
            <View style={styles.cardHeader}>
                <Text style={styles.cardKicker}>{kicker}</Text>
                <Text accessibilityRole="header" style={styles.cardTitle}>
                    {title}
                </Text>
            </View>

            <View style={styles.cardDivider}/>

            {rows.length === 0 ? (
                <Text style={styles.emptyCardText}>{emptyText}</Text>
            ) : (
                <View style={styles.rowsContainer}>
                    {rows.map((row) => {
                        const widthPercent = row.count > 0 ? Math.max((row.count / max) * 100, 3) : 0;
                        return (
                            <View
                                key={row.id}
                                accessible
                                accessibilityLabel={
                                    row.meta
                                        ? `${row.label}, ${row.meta}: ${row.count}`
                                        : `${row.label}: ${row.count}`
                                }
                                style={styles.barRow}
                            >
                                <View style={styles.barLabelRow}>
                                    <View style={styles.barTextGroup}>
                                        <Text style={styles.barLabel} numberOfLines={2}>
                                            {row.label}
                                        </Text>
                                        {row.meta && (
                                            <Text style={styles.barMeta} numberOfLines={1}>
                                                {row.meta}
                                            </Text>
                                        )}
                                    </View>
                                    <Text style={styles.barValue}>
                                        {row.count.toLocaleString("pt-BR")}
                                    </Text>
                                </View>
                                <View style={styles.barTrack}>
                                    <View style={[styles.barFill, {width: `${widthPercent}%`}]}/>
                                </View>
                            </View>
                        );
                    })}
                </View>
            )}
        </View>
    );
}

function SpinningRefreshIcon({
                                 spinning,
                                 color,
                                 size = 14,
                             }: {
    spinning: boolean;
    color: string;
    size?: number;
}) {
    const rotation = useSharedValue(0);

    useEffect(() => {
        if (spinning) {
            rotation.value = 0;
            rotation.value = withRepeat(
                withTiming(360, {duration: 750, easing: Easing.linear}),
                -1,
                false
            );
        } else {
            cancelAnimation(rotation);
            rotation.value = withTiming(0, {duration: 180, easing: Easing.out(Easing.ease)});
        }

        return () => cancelAnimation(rotation);
    }, [spinning, rotation]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{rotate: `${rotation.value}deg`}],
    }));

    return (
        <Animated.View style={animatedStyle}>
            <RefreshCw size={size} color={color}/>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    mobileAppBar: {
        width: "100%",
        zIndex: 10,
        backgroundColor: "rgba(20, 17, 15, 0.92)",
        borderBottomWidth: 1,
        borderBottomColor: Colors.borderSubtle,
        paddingHorizontal: Spacing.sm,
    },
    mobileAppBarInner: {
        width: "100%",
        alignSelf: "center",
        flexDirection: "row",
        alignItems: "center",
        height: 54,
        gap: Spacing.xs + 2,
    },
    mobileIconButton: {
        width: 40,
        height: 40,
        borderRadius: Radii.full,
        alignItems: "center",
        justifyContent: "center",
        ...Platform.select({
            web: {
                cursor: "pointer" as any,
                transitionDuration: "150ms" as any,
            },
        }),
    },
    mobileIconButtonActive: {
        backgroundColor: Colors.bgElevated,
    },
    mobileAppBarTitle: {
        ...Typography.h3,
        fontFamily: Fonts.display,
        fontSize: 19,
        lineHeight: 24,
        letterSpacing: -0.3,
        color: Colors.textPrimary,
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: Spacing.md,
        paddingTop: Spacing.md,
        paddingBottom: Spacing.xxxl,
    },
    scrollContentDesktop: {
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.xl,
    },
    content: {
        width: "100%",
        maxWidth: Layout.maxContentWidth,
        alignSelf: "center",
    },
    contentTablet: {
        maxWidth: 760,
    },
    topBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: Spacing.lg,
    },
    topBarButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        minHeight: 38,
        paddingHorizontal: Spacing.md,
        borderRadius: Radii.md,
        backgroundColor: "rgba(31, 26, 23, 0.88)",
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        ...Platform.select({
            web: {
                cursor: "pointer" as any,
                transitionDuration: "150ms" as any,
            },
        }),
    },
    topBarButtonHover: {
        backgroundColor: Colors.bgElevated,
        borderColor: Colors.accentPrimary,
    },
    topBarButtonText: {
        ...Typography.bodySmall,
        fontFamily: Fonts.bodyMedium,
        color: Colors.textPrimary,
    },
    topBarSecondaryText: {
        ...Typography.bodySmall,
        color: Colors.textSecondary,
    },
    heroRow: {
        gap: Spacing.lg,
    },
    heroRowDesktop: {
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: Spacing.xl,
    },
    heroTextBlock: {
        flex: 1,
        gap: Spacing.xs,
    },
    title: {
        ...Typography.heroTitle,
        fontSize: 32,
        lineHeight: 38,
        color: Colors.textPrimary,
    },
    titleDesktop: {
        fontSize: 42,
        lineHeight: 48,
    },
    subtitle: {
        ...Typography.body,
        color: Colors.textSecondary,
        marginTop: Spacing.xs,
    },
    subtitleMobile: {
        ...Typography.bodySmall,
        lineHeight: 21,
        marginTop: 0,
    },
    periodTrack: {
        flexDirection: "row",
        alignItems: "center",
        padding: 4,
        gap: 4,
        borderRadius: Radii.md,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        backgroundColor: "rgba(31, 26, 23, 0.9)",
    },
    periodTrackFull: {
        width: "100%",
    },
    periodSegment: {
        minHeight: 38,
        paddingHorizontal: Spacing.md,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: Radii.sm + 2,
        ...Platform.select({
            web: {
                cursor: "pointer" as any,
                transitionDuration: "150ms" as any,
            },
        }),
    },
    periodSegmentFlex: {
        flex: 1,
        paddingHorizontal: Spacing.sm,
    },
    periodSegmentHover: {
        backgroundColor: Colors.bgElevated,
    },
    periodSegmentSelected: {
        backgroundColor: Colors.accentPrimary,
    },
    periodText: {
        ...Typography.bodySmall,
        fontFamily: Fonts.bodyMedium,
        color: Colors.textSecondary,
    },
    periodTextSelected: {
        color: Colors.textInverse,
        fontFamily: Fonts.bodySemiBold,
    },
    sectionDivider: {
        height: 1,
        width: "100%",
        backgroundColor: Colors.borderSubtle,
        marginTop: Spacing.lg,
        marginBottom: Spacing.xl,
    },
    stateBox: {
        alignItems: "center",
        gap: Spacing.sm,
        paddingVertical: Spacing.xxl,
        paddingHorizontal: Spacing.xl,
        borderRadius: Radii.lg,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        backgroundColor: "rgba(31, 26, 23, 0.88)",
    },
    stateIconBox: {
        width: 48,
        height: 48,
        borderRadius: Radii.md,
        backgroundColor: Colors.bgPrimary,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: Spacing.xs,
    },
    stateTitle: {
        ...Typography.h3,
        color: Colors.textPrimary,
        textAlign: "center",
    },
    stateText: {
        ...Typography.bodySmall,
        color: Colors.textSecondary,
        textAlign: "center",
        maxWidth: 460,
    },
    retryButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        minHeight: 44,
        marginTop: Spacing.sm,
        paddingHorizontal: Spacing.lg,
        borderRadius: Radii.md,
        backgroundColor: Colors.accentPrimary,
        ...Platform.select({
            web: {
                cursor: "pointer" as any,
                transitionDuration: "150ms" as any,
            },
        }),
    },
    retryButtonHover: {
        backgroundColor: Colors.accentPrimaryHover,
    },
    retryText: {
        ...Typography.bodySemiBold,
        fontSize: 14,
        color: Colors.textInverse,
    },
    statsStack: {
        gap: Spacing.md,
    },
    kpiRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: Spacing.md,
    },
    kpiCard: {
        flexGrow: 1,
        flexBasis: 180,
        padding: Spacing.lg,
        borderRadius: Radii.lg,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        backgroundColor: "rgba(31, 26, 23, 0.9)",
        gap: Spacing.xs,
    },
    kpiHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: Spacing.sm,
        marginBottom: Spacing.xs,
    },
    kpiKicker: {
        ...Typography.coordinate,
        color: Colors.textSecondary,
    },
    kpiIconBox: {
        width: 32,
        height: 32,
        borderRadius: Radii.md,
        backgroundColor: Colors.bgPrimary,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        alignItems: "center",
        justifyContent: "center",
    },
    kpiValue: {
        ...Typography.heroTitle,
        fontSize: 34,
        lineHeight: 40,
        color: Colors.textPrimary,
    },
    kpiSubtitle: {
        ...Typography.bodySmall,
        fontSize: 13,
        color: Colors.textMuted,
    },
    modeList: {
        gap: Spacing.md,
    },
    modeListDesktop: {
        flexDirection: "row",
        gap: Spacing.xl,
    },
    modeItem: {
        gap: 8,
    },
    modeItemDesktop: {
        flex: 1,
    },
    modeValueGroup: {
        flexDirection: "row",
        alignItems: "baseline",
        gap: Spacing.sm,
    },
    modePercent: {
        ...Typography.coordinate,
        color: Colors.accentPrimary,
    },
    grid: {
        gap: Spacing.md,
    },
    gridDesktop: {
        flexDirection: "row",
        flexWrap: "wrap",
    },
    card: {
        padding: Spacing.lg,
        borderRadius: Radii.lg,
        borderWidth: 1,
        borderColor: Colors.borderSubtle,
        backgroundColor: "rgba(31, 26, 23, 0.9)",
        gap: Spacing.md,
    },
    gridCardDesktop: {
        flexBasis: "48%",
        flexGrow: 1,
    },
    cardHeader: {
        gap: 2,
    },
    cardKicker: {
        ...Typography.coordinate,
        fontSize: 11,
        color: Colors.accentPrimary,
    },
    cardTitle: {
        ...Typography.h3,
        color: Colors.textPrimary,
    },
    cardDivider: {
        height: 1,
        width: "100%",
        backgroundColor: Colors.borderSubtle,
    },
    emptyCardText: {
        ...Typography.bodySmall,
        color: Colors.textMuted,
    },
    rowsContainer: {
        gap: Spacing.md,
    },
    barRow: {
        gap: 8,
    },
    barLabelRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: Spacing.md,
    },
    barTextGroup: {
        flex: 1,
        gap: 2,
    },
    barLabel: {
        ...Typography.bodySmall,
        fontFamily: Fonts.bodyMedium,
        color: Colors.textPrimary,
    },
    barMeta: {
        ...Typography.coordinate,
        fontSize: 11,
        lineHeight: 15,
        color: Colors.textMuted,
    },
    barValue: {
        ...Typography.bodySmall,
        fontFamily: Fonts.monoMedium,
        color: Colors.textPrimary,
    },
    barTrack: {
        height: 5,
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

