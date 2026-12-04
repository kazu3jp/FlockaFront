import { CardFormScreen } from '@/components/card/CardFormScreen';
import { CardPhoto } from '@/components/card/CardPhoto';
import { pushInputLinks, useInputBasicInfoParams } from '@/components/card/cardUploadFlow';
import { GlassTextField, PrimaryButton } from '@/components/glass';
import { useState } from 'react';

export default function InputBasicInfo() {
  const { imageUri } = useInputBasicInfoParams();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');

  return (
    <CardFormScreen
      title="名前・ひとこと"
      step={1}
      thumbnail={<CardPhoto uri={imageUri} style={{ width: 72, borderRadius: 12 }} />}
      footer={
        <PrimaryButton
          label="次へ"
          disabled={!name.trim() || !imageUri}
          onPress={() => pushInputLinks({ imageUri, name, bio })}
        />
      }>
      <GlassTextField label="名前（必須）" value={name} onChangeText={setName} maxLength={50} />
      <GlassTextField
        label={`ひとこと（${bio.length}/80）`}
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={80}
        textAlignVertical="top"
        style={{ minHeight: 104, paddingTop: 12 }}
      />
    </CardFormScreen>
  );
}
