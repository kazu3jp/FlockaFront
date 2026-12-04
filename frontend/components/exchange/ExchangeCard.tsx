import { AppText, MeishiCard, type MeishiCardProps } from '@/components/glass';
import { spacing } from '@/constants/theme';
import { apiClient, type Card } from '@/utils/api';
import { StyleSheet } from 'react-native';

type Props = Pick<MeishiCardProps, 'width' | 'style' | 'shadow'> & { card: Card };

/** 交換相手の名刺（大）。画像が無い名刺は、淡い面に名前を載せる。 */
export function ExchangeCard({ card, width, style, shadow }: Props) {
  const uri = apiClient.resolveCardImageUrl(card.image_url, card.image_key);
  return (
    <MeishiCard uri={uri} width={width} style={style} shadow={shadow} accessibilityLabel={`${card.card_name}の名刺`}>
      {!uri && (
        <AppText variant="title" numberOfLines={2} style={styles.name}>{card.card_name}</AppText>
      )}
    </MeishiCard>
  );
}

const styles = StyleSheet.create({
  name: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: 22 },
});
