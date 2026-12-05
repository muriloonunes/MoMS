import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {Platform, Pressable, StyleSheet, View} from "react-native";
import Animated, {
    Extrapolation,
    interpolate,
    useAnimatedRef,
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
} from "react-native-reanimated";
import {ChevronDown, ChevronUp} from "lucide-react-native";
import {Colors, Layout, Radii, Shadows} from "@/constants/theme";
import {useResponsive} from "@/hooks/use-responsive";
import {useInteractions} from "@/hooks/use-interactions";
import {SectionData} from "@/data/museum-section";
import {GlossaryEntry} from "@/data/glossary";
import {ActiveGlossaryState, GlossaryAnchor, GlossaryOverlay} from "@/components/glossary-overlay";
import {scheduleOnRN} from "react-native-worklets";
import {PageLayoutMetric, ScrollytellingStageProps} from "@/components/scrollytelling/types";
import {buildFullImageTracks, buildSplitTracks} from "@/components/scrollytelling/utils";
import {sharedSlideStyles} from "@/components/scrollytelling/shared-styles";
import {TopHud} from "@/components/scrollytelling/top-hud";
import {FixedCoverStage} from "@/components/scrollytelling/fixed-cover-stage";
import {FullImageTrackLayer} from "@/components/scrollytelling/full-image-track-layer";
import {SplitTrackLayer} from "@/components/scrollytelling/split-track-layer";
import {SplitStorySlide} from "@/components/scrollytelling/slides/split-story-slide";
import {TextOnlyStorySlide} from "@/components/scrollytelling/slides/text-only-story-slide";
import {FullImageOverlaySlide} from "@/components/scrollytelling/slides/full-image-overlay-slide";
import {SectionFooterSlide} from "@/components/scrollytelling/slides/section-footer-slide";

export type {ScrollytellingStageProps};

/**
 * Orquestrador principal da experiência de Scrollytelling de uma seção do museu.
 *
 * Arquitetura em camadas:
 * 1. **HUD Superior ([`TopHud`](./scrollytelling/top-hud.tsx))**: Barra de navegação fixa com indicador de progresso.
 * 2. **Camada de Palco Traseira (`fullBleedLayer` antes do `ScrollView`)**:
 *    - Renderiza a capa animada ([`FixedCoverStage`](./scrollytelling/fixed-cover-stage.tsx));
 *    - Renderiza todas as trilhas de tela cheia ([`FullImageTrackLayer`](./scrollytelling/full-image-track-layer.tsx));
 *    - No **desktop**, renderiza também as trilhas de imagem dividida ([`SplitTrackLayer`](./scrollytelling/split-track-layer.tsx)).
 * 3. **Camada de Rolagem (`Animated.ScrollView`)**:
 *    - Contém um espaçador transparente inicial equivalente à altura das páginas de capa (`stageHeight * coverPagesCount`);
 *    - Renderiza os slides narrativos ([`SplitStorySlide`](./scrollytelling/slides/split-story-slide.tsx), [`TextOnlyStorySlide`](./scrollytelling/slides/text-only-story-slide.tsx), [`FullImageOverlaySlide`](./scrollytelling/slides/full-image-overlay-slide.tsx)),
 *      medindo a posição (`y`) e altura reais de cada slide para que textos longos possam crescer sem dessincronizar as imagens fixas;
 *    - Finaliza com o rodapé da seção ([`SectionFooterSlide`](./scrollytelling/slides/section-footer-slide.tsx)).
 * 4. **Camada de Palco Frontal Mobile (`fullBleedLayer` após o `ScrollView`)**:
 *    - No **mobile**, as trilhas [`SplitTrackLayer`](./scrollytelling/split-track-layer.tsx) são posicionadas acima do `ScrollView`
 *      com `pointerEvents="none"` e escudo superior opaco, garantindo que o texto rolável passe por baixo da imagem sem cobri-la.
 * 5. **Controles Flutuantes e Glossário**:
 *    - Botões flutuantes superior/inferior (`ChevronUp`/`ChevronDown`) e suporte a setas do teclado na Web para avançar/retroceder página a página;
 *    - Modal/popover de glossário ([`GlossaryOverlay`](./glossary-overlay.tsx)) acionado pelos termos destacados no texto.
 */
export function ScrollytellingStage({
                                        section,
                                        navigationMode,
                                        onBackHome,
                                        onSelectSection,
                                    }: ScrollytellingStageProps) {
    const {width, height, isDesktop} = useResponsive();
    const reduceMotion = useReducedMotion();
    const {sendInteraction} = useInteractions(navigationMode);
    const [stageHeight, setStageHeight] = useState(Math.max(height - 56, 560));

    const scrollRef = useAnimatedRef<Animated.ScrollView>();
    const scrollY = useSharedValue(0);
    const contentHeight = useSharedValue(0);
    const [activeGlossary, setActiveGlossary] = useState<ActiveGlossaryState | null>(null);
    const [glossaryOpen, setGlossaryOpen] = useState(false);
    const [currentPageIndex, setCurrentPageIndex] = useState(0);
    const [measuredHeightsBySection, setMeasuredHeightsBySection] = useState<{
        sectionId: SectionData["sectionId"];
        heights: Record<number, number>;
    }>({sectionId: section.sectionId, heights: {}});
    const hoverCloseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const glossaryScrollStateRef = useRef({open: false, openScrollY: 0, isDesktop: false});

    // Se a seção possuir extraText, a capa ocupa 2 páginas de scroll em vez de 1
    const hasExtraIntroPage = Boolean(section.extraText && section.extraText.trim().length > 0);
    const coverPagesCount = hasExtraIntroPage ? 2 : 1;
    const totalPages = coverPagesCount + section.steps.length + 1;
    const activeStepIndex = currentPageIndex - coverPagesCount;
    const activeStep =
        activeStepIndex >= 0 && activeStepIndex < section.steps.length
            ? section.steps[activeStepIndex]
            : null;

    // Constrói o vetor contínuo de posição (y) e altura de cada página acumulando as alturas reais medidas.
    // Acumular `cursorY` a partir das alturas evita dessincronia na Web quando um slide cresce e os seguintes
    // mudam de `y` sem alterar a própria altura (caso em que o ResizeObserver não redispara `onLayout` neles).
    const pageLayouts = useMemo<PageLayoutMetric[]>(() => {
        const currentHeights =
            measuredHeightsBySection.sectionId === section.sectionId
                ? measuredHeightsBySection.heights
                : {};
        const result: PageLayoutMetric[] = [];
        let cursorY = 0;

        for (let i = 0; i < totalPages; i++) {
            const h = i < coverPagesCount ? stageHeight : (currentHeights[i] ?? stageHeight);
            result.push({y: cursorY, height: h});
            cursorY += h;
        }

        return result;
    }, [totalPages, coverPagesCount, stageHeight, measuredHeightsBySection, section.sectionId]);

    const scrollMetricsRef = useRef({pageLayouts, stageHeight, totalPages});
    useEffect(() => {
        scrollMetricsRef.current = {pageLayouts, stageHeight, totalPages};
    }, [pageLayouts, stageHeight, totalPages]);

    const handleSlideLayout = useCallback(
        (pageIndex: number, h: number) => {
            if (h <= 0) return;
            setMeasuredHeightsBySection((prev) => {
                const currentHeights =
                    prev.sectionId === section.sectionId ? prev.heights : {};
                const current = currentHeights[pageIndex];
                if (current !== undefined && Math.abs(current - h) <= 1) {
                    return prev;
                }
                return {
                    sectionId: section.sectionId,
                    heights: {
                        ...currentHeights,
                        [pageIndex]: h,
                    },
                };
            });
        },
        [section.sectionId]
    );

    useEffect(() => {
        if (!activeStep) return;

        // Revisitas contam: voltar a um passo gera um novo evento.
        sendInteraction({
            eventType: "STEP_VIEWED",
            screen: "era",
            phase: "story",
            targetId: `${section.sectionId}:${activeStep.id}`,
        });
    }, [activeStep, section.sectionId, sendInteraction]);

    useEffect(() => {
        // A trilha só termina quando o visitante a percorreu de forma guiada até o rodapé da última seção.
        if (navigationMode !== "GUIDED") return;
        if (section.sectionId !== "5" || currentPageIndex !== totalPages - 1) return;

        sendInteraction({
            eventType: "TRAIL_COMPLETED",
            screen: "era",
            phase: "footer",
            targetId: section.sectionId,
        });
    }, [currentPageIndex, navigationMode, section.sectionId, sendInteraction, totalPages]);

    // Sincroniza o índice da página ativa levando em conta tanto slides maiores que stageHeight
    // quanto o rodapé mais compacto (quando o scroll atinge o final real do conteúdo).
    const updatePageIndex = useCallback((offsetY: number, currentContentHeight: number) => {
        const glossaryScroll = glossaryScrollStateRef.current;
        if (glossaryScroll.open && glossaryScroll.isDesktop && Math.abs(offsetY - glossaryScroll.openScrollY) > 130) {
            glossaryScroll.open = false;
            setGlossaryOpen(false);
        }

        const {
            pageLayouts: layouts,
            stageHeight: currentStageHeight,
            totalPages: currentTotalPages,
        } = scrollMetricsRef.current;

        const maxScroll =
            currentContentHeight > currentStageHeight
                ? currentContentHeight - currentStageHeight
                : (currentTotalPages - 1) * currentStageHeight;

        if (maxScroll > 0 && offsetY >= maxScroll - 24) {
            setCurrentPageIndex(currentTotalPages - 1);
            return;
        }

        let activeIndex = 0;
        for (let i = 0; i < currentTotalPages - 1; i++) {
            const startY = layouts[i]?.y ?? i * currentStageHeight;
            if (offsetY >= startY - currentStageHeight * 0.45) {
                activeIndex = i;
            }
        }
        setCurrentPageIndex(activeIndex);
    }, []);

    // Atualiza o SharedValue de scroll na UI thread (Reanimated) e sincroniza o índice da página na thread JS
    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y;
            contentHeight.value = event.contentSize.height;
            scheduleOnRN(updatePageIndex, event.contentOffset.y, event.contentSize.height);
        },
    });

    const scrollToPage = useCallback(
        (targetIndex: number) => {
            const clamped = Math.max(0, Math.min(totalPages - 1, targetIndex));
            setCurrentPageIndex(clamped);

            const maxScroll =
                contentHeight.value > stageHeight
                    ? contentHeight.value - stageHeight
                    : Math.max(pageLayouts[totalPages - 1]?.y ?? (totalPages - 1) * stageHeight, 0);

            const targetY =
                clamped === totalPages - 1
                    ? maxScroll
                    : Math.min(pageLayouts[clamped]?.y ?? clamped * stageHeight, maxScroll);

            scrollRef.current?.scrollTo({
                y: targetY,
                animated: !reduceMotion,
            });
        },
        [totalPages, stageHeight, pageLayouts, scrollRef, contentHeight, reduceMotion]
    );

    // Atalhos de teclado na Web (Setas e PageUp/PageDown) para navegação página a página
    useEffect(() => {
        if (Platform.OS !== "web") return;

        const handleKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.isContentEditable)
            ) {
                return;
            }

            if (e.key === "ArrowDown" || e.key === "PageDown") {
                e.preventDefault();
                scrollToPage(currentPageIndex + 1);
            } else if (e.key === "ArrowUp" || e.key === "PageUp") {
                e.preventDefault();
                scrollToPage(currentPageIndex - 1);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [currentPageIndex, scrollToPage]);

    // Calcula a largura percentual da barra de progresso no topo usando o limite máximo real de rolagem
    const progressBarStyle = useAnimatedStyle(() => {
        const fallbackMax = Math.max((totalPages - 1) * stageHeight, 1);
        const realMax =
            contentHeight.value > stageHeight
                ? Math.max(contentHeight.value - stageHeight, 1)
                : fallbackMax;

        const progress = interpolate(
            scrollY.value,
            [0, realMax],
            [0, 100],
            Extrapolation.CLAMP
        );
        return {width: `${progress}%`};
    });

    const nextSectionId = useMemo(() => {
        const num = Number(section.sectionId);
        return num < 5 ? (String(num + 1) as SectionData["sectionId"]) : null;
    }, [section.sectionId]);

    const prevSectionId = useMemo(() => {
        const num = Number(section.sectionId);
        return num > 1 ? (String(num - 1) as SectionData["sectionId"]) : null;
    }, [section.sectionId]);

    // Constrói as trilhas agrupadas para passos full-image e split
    const fullImageTracks = useMemo(
        () => buildFullImageTracks(section.steps, coverPagesCount, isDesktop),
        [section.steps, coverPagesCount, isDesktop]
    );

    const {splitTracks, splitStepMeta} = useMemo(
        () => buildSplitTracks(section.steps, coverPagesCount, isDesktop),
        [section.steps, coverPagesCount, isDesktop]
    );

    useEffect(() => {
        glossaryScrollStateRef.current.isDesktop = isDesktop;
        glossaryScrollStateRef.current.open = glossaryOpen;
    }, [isDesktop, glossaryOpen]);

    useEffect(() => {
        return () => {
            if (hoverCloseTimeout.current) {
                clearTimeout(hoverCloseTimeout.current);
            }
        };
    }, []);

    const handleOpenGlossary = (entry: GlossaryEntry, anchor?: GlossaryAnchor) => {
        if (hoverCloseTimeout.current) {
            clearTimeout(hoverCloseTimeout.current);
            hoverCloseTimeout.current = null;
        }

        if (activeGlossary?.entry.id !== entry.id || !glossaryOpen) {
            sendInteraction({
                eventType: "GLOSSARY_OPENED",
                screen: "era",
                phase: "glossary",
                targetId: `${section.sectionId}:${entry.id}`,
            });
        }

        glossaryScrollStateRef.current = {
            open: true,
            openScrollY: scrollY.value,
            isDesktop,
        };
        setActiveGlossary({entry, anchor});
        setGlossaryOpen(true);
    };

    const handleScheduleCloseGlossary = () => {
        if (!isDesktop) return;
        if (hoverCloseTimeout.current) clearTimeout(hoverCloseTimeout.current);
        hoverCloseTimeout.current = setTimeout(() => {
            hoverCloseTimeout.current = null;
            setGlossaryOpen(false);
        }, 220);
    };

    const handleCancelCloseGlossary = () => {
        if (hoverCloseTimeout.current) {
            clearTimeout(hoverCloseTimeout.current);
            hoverCloseTimeout.current = null;
        }
        if (activeGlossary) {
            setGlossaryOpen(true);
        }
    };

    const handleRequestCloseGlossary = useCallback(() => {
        if (hoverCloseTimeout.current) {
            clearTimeout(hoverCloseTimeout.current);
            hoverCloseTimeout.current = null;
        }
        setGlossaryOpen(false);
    }, []);

    const handleGlossaryExited = useCallback(() => {
        setGlossaryOpen(false);
        setActiveGlossary(null);
    }, []);

    const handleForwardWheelScroll = useCallback(
        (deltaY: number) => {
            if (Platform.OS !== "web" || !deltaY) return;
            const current = scrollRef.current as any;
            const scrollNode = current?.getScrollableNode?.() ?? current;
            if (typeof scrollNode?.scrollBy === "function") {
                scrollNode.scrollBy({top: deltaY});
                return;
            }
            scrollRef.current?.scrollTo({
                y: Math.max(0, scrollY.value + deltaY),
                animated: false,
            });
        },
        [scrollRef, scrollY]
    );

    return (
        <View style={styles.root}>
            <TopHud
                section={section}
                isDesktop={isDesktop}
                prevSectionId={prevSectionId}
                nextSectionId={nextSectionId}
                pageNumber={currentPageIndex + 1}
                totalPages={totalPages}
                onBackHome={onBackHome}
                onSelectSection={onSelectSection}
                progressBarStyle={progressBarStyle}
            />

            <View
                style={styles.stageViewport}
                onLayout={(e) => {
                    const h = e.nativeEvent.layout.height;
                    if (h > 200 && Math.abs(h - stageHeight) > 2) {
                        setStageHeight(h);
                    }
                }}
            >
                <View style={sharedSlideStyles.fullBleedLayer} pointerEvents="none">
                    <FixedCoverStage
                        section={section}
                        coverPagesCount={coverPagesCount}
                        pageHeight={stageHeight}
                        isDesktop={isDesktop}
                        scrollY={scrollY}
                    />

                    {fullImageTracks.map((track) => (
                        <FullImageTrackLayer
                            key={track.id}
                            track={track}
                            pageHeight={stageHeight}
                            pageLayouts={pageLayouts}
                            stageWidth={width}
                            stageHeight={stageHeight}
                            isDesktop={isDesktop}
                            scrollY={scrollY}
                        />
                    ))}

                    {isDesktop &&
                        splitTracks.map((track) => (
                            <SplitTrackLayer
                                key={`split-track-${track.id}`}
                                track={track}
                                pageHeight={stageHeight}
                                pageLayouts={pageLayouts}
                                stageWidth={width}
                                isDesktop={isDesktop}
                                scrollY={scrollY}
                            />
                        ))}
                </View>

                <Animated.ScrollView
                    ref={scrollRef}
                    onScroll={scrollHandler}
                    onContentSizeChange={(_w, h) => {
                        if (h > 0) {
                            // SharedValue do Reanimated é um contêiner mutável por design; a regra de imutabilidade
                            // do React Compiler não reconhece esse padrão fora de um worklet.
                            // eslint-disable-next-line react-hooks/immutability
                            contentHeight.value = h;
                        }
                    }}
                    scrollEventThrottle={16}
                    showsVerticalScrollIndicator={isDesktop}
                >
                    <View style={{height: stageHeight * coverPagesCount}} pointerEvents="none"/>

                    {section.steps.map((step, index) => {
                        const pageIndex = coverPagesCount + index;

                        const slideContent =
                            step.layout === "split" ? (
                                <SplitStorySlide
                                    step={step}
                                    sequenceMeta={splitStepMeta[step.id]}
                                    pageHeight={stageHeight}
                                    isDesktop={isDesktop}
                                    onOpenGlossary={handleOpenGlossary}
                                    onLeaveGlossary={handleScheduleCloseGlossary}
                                />
                            ) : step.layout === "text-only" ? (
                                <TextOnlyStorySlide
                                    step={step}
                                    pageHeight={stageHeight}
                                    isDesktop={isDesktop}
                                    onOpenGlossary={handleOpenGlossary}
                                    onLeaveGlossary={handleScheduleCloseGlossary}
                                />
                            ) : (
                                <FullImageOverlaySlide
                                    step={step}
                                    pageHeight={stageHeight}
                                    isDesktop={isDesktop}
                                    onOpenGlossary={handleOpenGlossary}
                                    onLeaveGlossary={handleScheduleCloseGlossary}
                                />
                            );

                        return (
                            <View
                                key={step.id}
                                onLayout={(e) =>
                                    handleSlideLayout(
                                        pageIndex,
                                        e.nativeEvent.layout.height
                                    )
                                }
                            >
                                {slideContent}
                            </View>
                        );
                    })}

                    <View
                        onLayout={(e) =>
                            handleSlideLayout(
                                totalPages - 1,
                                e.nativeEvent.layout.height
                            )
                        }
                    >
                        <SectionFooterSlide
                            isDesktop={isDesktop}
                            sources={section.sources}
                            nextSectionId={nextSectionId}
                            prevSectionId={prevSectionId}
                            onBackHome={onBackHome}
                            onSelectSection={onSelectSection}
                        />
                    </View>
                </Animated.ScrollView>

                {!isDesktop && (
                    <View style={sharedSlideStyles.fullBleedLayer} pointerEvents="none">
                        {splitTracks.map((track) => (
                            <SplitTrackLayer
                                key={`split-track-mobile-${track.id}`}
                                track={track}
                                pageHeight={stageHeight}
                                pageLayouts={pageLayouts}
                                stageWidth={width}
                                isDesktop={isDesktop}
                                scrollY={scrollY}
                            />
                        ))}
                    </View>
                )}

                {currentPageIndex > 0 && (
                    <View style={styles.floatingTopChevronWrapper} pointerEvents="box-none">
                        <Pressable
                            onPress={() => scrollToPage(currentPageIndex - 1)}
                            accessibilityRole="button"
                            accessibilityLabel="Subir para o trecho anterior"
                            style={({hovered, pressed}: any) => [
                                styles.floatingChevronBtn,
                                hovered && styles.floatingChevronBtnHover,
                                pressed && {opacity: 0.8},
                            ]}
                        >
                            <ChevronUp size={18} color={Colors.textPrimary}/>
                        </Pressable>
                    </View>
                )}

                {currentPageIndex < totalPages - 1 && (
                    <View style={styles.floatingBottomChevronWrapper} pointerEvents="box-none">
                        <Pressable
                            onPress={() => scrollToPage(currentPageIndex + 1)}
                            accessibilityRole="button"
                            accessibilityLabel="Descer para o próximo trecho"
                            style={({hovered, pressed}: any) => [
                                styles.floatingChevronBtn,
                                hovered && styles.floatingChevronBtnHover,
                                pressed && {opacity: 0.8},
                            ]}
                        >
                            <ChevronDown size={18} color={Colors.textPrimary}/>
                        </Pressable>
                    </View>
                )}
            </View>

            <GlossaryOverlay
                activeState={activeGlossary}
                isOpen={glossaryOpen}
                isDesktop={isDesktop}
                viewportWidth={width}
                viewportHeight={height}
                onHoverEnter={handleCancelCloseGlossary}
                onHoverLeave={handleScheduleCloseGlossary}
                onRequestClose={handleRequestCloseGlossary}
                onClose={handleGlossaryExited}
                onWheelScroll={handleForwardWheelScroll}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: Colors.bgPrimary,
    },
    stageViewport: {
        flex: 1,
        position: "relative",
        overflow: "hidden",
    },
    floatingTopChevronWrapper: {
        position: "absolute",
        top: 14,
        left: 0,
        right: 0,
        alignItems: "center",
        zIndex: 15,
    },
    floatingBottomChevronWrapper: {
        position: "absolute",
        bottom: 16,
        left: 0,
        right: 0,
        alignItems: "center",
        zIndex: 15,
    },
    floatingChevronBtn: {
        width: Layout.minTouchTarget,
        height: Layout.minTouchTarget,
        borderRadius: Radii.full,
        backgroundColor: "rgba(31, 26, 23, 0.88)",
        borderWidth: 1,
        borderColor: Colors.borderStrong,
        alignItems: "center",
        justifyContent: "center",
        ...Shadows.card,
        ...Platform.select({web: {cursor: "pointer" as any}}),
    },
    floatingChevronBtnHover: {
        borderColor: Colors.accentPrimary,
        backgroundColor: Colors.bgElevated,
    },
});