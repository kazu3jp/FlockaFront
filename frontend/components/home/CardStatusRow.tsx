import { ExchangeWithChip } from '@/components/exchange/ExchangeWithChip';
import { Icon, StepDots } from '@/components/glass';
import { colors, radii, spacing } from '@/constants/theme';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/glass/Pressable';

type Props = {
  cardName: string;
  imageUri?: string;
  count: number;
  index: number;
};

/** 名刺の下の行: 「写真部 で交換」のチップ、ページのドット、最後に名刺を足す小さな＋。 */
export function CardStatusRow({ cardName, imageUri, count, index }: Props) {
  return (
    <View style={styles.row}>
      <ExchangeWithChip cardName={cardName} imageUri={imageUri} />
      <View style={styles.dots}>
        {count > 1 && <StepDots count={count} current={index} accessibilityLabel={`${count}枚中${index + 1}枚目の名刺`} />}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="名刺を追加"
          hitSlop={14}
          onPress={() => router.navigate('/create-card')}
          style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
          <Icon name="plus" size={10} color={colors.secondaryText} strokeWidth={2.4} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  add: {
    width: 16, height: 16, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.inactive,
  },
  pressed: { opacity: 0.5 },
});
