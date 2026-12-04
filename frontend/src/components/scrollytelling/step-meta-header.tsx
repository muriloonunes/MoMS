import {sharedSlideStyles} from "@/components/scrollytelling/shared-styles";
import {StyleSheet, Text, View} from "react-native";
import {Colors, Radii, Spacing, Typography} from "@/constants/theme";
import {BrazilFlagIcon} from "@/components/scrollytelling/brazil-flag-icon";
import {useId} from "react";
import Svg, {Defs, LinearGradient, Rect, Stop} from "react-native-svg";

interface StepMetaHeaderProps {
    year?: string;
    title?: string;
    isBrazil?: boolean;
    onImageOverlay?: boolean;
    titleStyle?: any;
}
export function StepMetaHeader({
                                   year,
                                   title,
                                   isBrazil = false,
                                   onImageOverlay = false,
                                   titleStyle,
                               }: StepMetaHeaderProps) {
    const gradientId = useId().replace(/:/g, "");
    const showMetaRow = Boolean(year || isBrazil);

    return (
        <View>
            {isBrazil && !onImageOverlay && (
                <View style={styles.editorialRuleWrapper}>
                    <Svg width="100%" height="2" preserveAspectRatio="none">
                        <Defs>
                            <LinearGradient id={`br-rule-${gradientId}`} x1="0" y1="0" x2="1" y2="0">
                                <Stop offset="0" stopColor={Colors.brazilGold} stopOpacity="0.9"/>
                                <Stop offset="0.35" stopColor="#2E7D4F" stopOpacity="0.55"/>
                                <Stop offset="1" stopColor="#2E7D4F" stopOpacity="0"/>
                            </LinearGradient>
                        </Defs>
                        <Rect x="0" y="0" width="100%" height="2" fill={`url(#br-rule-${gradientId})`}/>
                    </Svg>
                </View>
            )}

            {showMetaRow && (
                <View style={[sharedSlideStyles.metaBadgeRow, isBrazil && styles.metaBadgeRowBrazil]}>
                    {isBrazil && (
                        <View
                            style={[
                                styles.brazilPill,
                                onImageOverlay && styles.brazilPillOnImage,
                            ]}
                        >
                            <BrazilFlagIcon size={17}/>
                            <Text style={styles.brazilPillText}>NO BRASIL</Text>
                        </View>
                    )}

                    {isBrazil && year && (
                        <View style={styles.metaDot}/>
                    )}

                    {year && (
                        <Text
                            style={[
                                sharedSlideStyles.stepYearText,
                                isBrazil && styles.stepYearBrazil,
                            ]}
                        >
                            {year}
                        </Text>
                    )}
                </View>
            )}

            {title && (
                <Text
                    accessibilityRole="header"
                    style={[sharedSlideStyles.stepHeading, titleStyle]}
                >
                    {title}
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    editorialRuleWrapper: {
        width: "100%",
        height: 2,
        marginBottom: Spacing.md,
        borderRadius: Radii.full,
        overflow: "hidden",
    },
    metaBadgeRowBrazil: {
        marginBottom: Spacing.sm + 2,
    },
    brazilPill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: Radii.full,
        backgroundColor: Colors.brazilGreenBg,
        borderWidth: 1,
        borderColor: Colors.brazilGoldBorder,
    },
    brazilPillOnImage: {
        backgroundColor: Colors.brazilGreenBgOverlay,
        borderColor: "rgba(228, 184, 82, 0.6)",
    },
    brazilPillText: {
        ...Typography.badge,
        fontSize: 10,
        lineHeight: 13,
        letterSpacing: 1.2,
        color: Colors.brazilGold,
    },
    metaDot: {
        width: 4,
        height: 4,
        borderRadius: Radii.full,
        backgroundColor: "rgba(228, 184, 82, 0.5)",
    },
    stepYearBrazil: {
        color: Colors.brazilGold,
    },
});