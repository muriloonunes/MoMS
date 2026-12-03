import {useWindowDimensions} from "react-native";
import {Layout} from "@/constants/theme";

/**
 * Informações de tela usadas para adaptar o layout.
 *
 * - `isMobile` (< 768 px), `isTablet` (768–1023 px) e `isDesktop` (>= 1024 px) seguem `Layout.breakpoints`.
 * - `isLandscape` indica orientação horizontal (largura maior que altura).
 * - `fluid(min, max)` devolve um valor que cresce de forma linear com a largura da tela, de `min` (360 px)
 *   até `max` (1280 px), sem sair desse intervalo. Serve para tipografia e espaçamentos que devem ter
 *   um tamanho intermediário em tablets, em vez de saltar do valor de celular para o de desktop.
 */
export function useResponsive() {
    const { width, height } = useWindowDimensions();
    const { mobile, desktop, wide } = Layout.breakpoints;

    const fluid = (min: number, max: number, fromWidth = 360, toWidth = 1280): number => {
        const progress = Math.min(1, Math.max(0, (width - fromWidth) / (toWidth - fromWidth)));
        return Math.round(min + (max - min) * progress);
    };

    return {
        width,
        height,
        isMobile: width < mobile,
        isTablet: width >= mobile && width < desktop,
        isDesktop: width >= desktop,
        isWide: width >= wide,
        isLandscape: width > height,
        fluid,
    };
}
