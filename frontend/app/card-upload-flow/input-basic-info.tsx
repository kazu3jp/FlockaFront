import { PrimaryButton } from '@/components/glass';
import { FormField, PhotoThumb } from '@/components/card/CardFormParts';
import { CardFormScreen } from '@/components/card/CardFormScreen';
import { pushInputLinks, useInputBasicInfoParams } from '@/components/card/cardUploadFlow';
import { useCardDraft } from '@/components/card/useCardDraft';
import { useRef } from 'react';
import type { TextInput } from 'react-native';

const BIO_MAX = 80;

export default function InputBasicInfo() {
  const { imageUri } = useInputBasicInfoParams();
  // 入力は下書きに残す（アプリを閉じても続きから）
  const { draft: { name, bio }, ready, update } = useCardDraft();
  const bioInput = useRef<TextInput>(null);
  const hasName = Boolean(name.trim());

  return (
    <CardFormScreen
      title="名前・ひとこと"
      step={1}
      thumbnail={<PhotoThumb uri={imageUri} />}
      footer={
        <PrimaryButton
          label="次へ"
          disabled={!ready || !hasName || !imageUri}
          onPress={() => pushInputLinks({ imageUri, name, bio })}
        />
      }>
      <FormField
        label="名前"
        value={name}
        editable={ready}
        onChangeText={(value) => void update({ name: value })}
        maxLength={50}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => bioInput.current?.focus()}
        hint={!ready || hasName ? undefined : '名前を入れると次へ進めます'}
      />
      <FormField
        label="ひとこと"
        value={bio}
        {...{ ref: bioInput }}
        editable={ready}
        onChangeText={(value) => void update({ bio: value })}
        multiline
        maxLength={BIO_MAX}
        placeholder="写真と散歩が好き"
        count={{ value: bio.length, max: BIO_MAX }}
      />
    </CardFormScreen>
  );
}
