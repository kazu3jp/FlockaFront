import { CardFormScreen } from '@/components/card/CardFormScreen';
import { CardPhoto } from '@/components/card/CardPhoto';
import { pushInputLinks, useInputBasicInfoParams } from '@/components/card/cardUploadFlow';
import { GlassTextField, PrimaryButton } from '@/components/glass';
import { useRef } from 'react';
import { Text, type TextInput } from 'react-native';
import { colors } from '@/constants/theme';
import { useCardDraft } from '@/components/card/useCardDraft';

export default function InputBasicInfo() {
  const { imageUri } = useInputBasicInfoParams();
  const { draft: { name, bio }, ready, update } = useCardDraft();
  const bioInput = useRef<TextInput>(null);

  return (
    <CardFormScreen
      title="名前・ひとこと"
      step={1}
      thumbnail={<CardPhoto uri={imageUri} style={{ width: 72, borderRadius: 12 }} />}
      footer={
        <PrimaryButton
          label="次へ"
          disabled={!ready || !name.trim() || !imageUri}
          onPress={() => pushInputLinks({ imageUri, name, bio })}
        />
      }>
      <GlassTextField label="名前（必須）" value={name} editable={ready} onChangeText={(name) => void update({ name })} maxLength={50}
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => bioInput.current?.focus()} />
      <GlassTextField
        label={`ひとこと（${bio.length}/80）`}
        value={bio}
        {...{ ref: bioInput }}
        editable={ready}
        onChangeText={(bio) => void update({ bio })}
        multiline
        maxLength={80}
        textAlignVertical="top"
        style={{ minHeight: 104, paddingTop: 12 }}
      />
      {ready && !name.trim() && <Text style={{ color: colors.secondaryText }}>名前を入力すると次へ進めます</Text>}
    </CardFormScreen>
  );
}
