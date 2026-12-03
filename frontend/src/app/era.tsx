import React, {useEffect} from "react";
import {useLocalSearchParams, useRouter} from "expo-router";
import {useInteractions} from "@/hooks/use-interactions";
import {ScreenContainer} from "@/components/screen-container";
import {ScrollytellingStage} from "@/components/scrollytelling-stage";
import {SECOES, SectionData} from "@/data/museum-section";
import {Platform} from "react-native";
import {NavigationMode} from "@/types/interaction";

export default function EraScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ eraId?: string; mode?: string }>();
    // "guided" vem do botão "Iniciar Trilha Guiada"; qualquer outro valor (ou ausência) é navegação livre.
    const navigationMode: NavigationMode = params.mode === "guided" ? "GUIDED" : "FREE";
    const {sendInteraction} = useInteractions(navigationMode);

    const currentId = (params.eraId && SECOES[params.eraId] ? params.eraId : "1") as SectionData["sectionId"];
    const section = SECOES[currentId];

    useEffect(() => {
        sendInteraction({
            eventType: "SECTION_OPENED",
            screen: "era",
            targetId: section.sectionId,
        });
    }, [section.sectionId, sendInteraction]);

    const handleBackHome = () => {
        if (Platform.OS === "web") {
            router.push("/");
            return;
        }

        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace("/");
        }
    };

    const handleSelectSection = (nextId: SectionData["sectionId"]) => {
        router.setParams({eraId: nextId});
    };

    return (
        <ScreenContainer fullBleed scrollable={false}>
            <ScrollytellingStage
                key={section.sectionId}
                section={section}
                navigationMode={navigationMode}
                onBackHome={handleBackHome}
                onSelectSection={handleSelectSection}
            />
        </ScreenContainer>
    );
}
