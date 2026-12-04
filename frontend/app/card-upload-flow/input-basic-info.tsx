import { PrimaryButton } from '@/components/glass';
import { FormField, PhotoThumb } from '@/components/card/CardFormParts';
import { CardFormScreen } from '@/components/card/CardFormScreen';
import { pushInputLinks, useInputBasicInfoParams } from '@/components/card/cardUploadFlow';
import { useState } from 'react';

const BIO_MAX = 80;

export default function InputBasicInfo() {
  const { imageUri } = useInputBasicInfoParams();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const hasName = Boolean(name.trim());

  return (
    <CardFormScreen
      title="名前・ひとこと"
      step={1}
      thumbnail={<PhotoThumb uri={imageUri} />}
      footer={
        <PrimaryButton
          label="次へ"
          disabled={!hasName || !imageUri}
          onPress={() => pushInputLinks({ imageUri, name, bio })}
        />
      }>
      <FormField
        label="名前"
        value={name}
        onChangeText={setName}
        maxLength={50}
        returnKeyType="next"
        hint={hasName ? undefined : '名前を入れると次へ進めます'}
      />
      <FormField
        label="ひとこと"
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={BIO_MAX}
        placeholder="写真と散歩が好き"
        count={{ value: bio.length, max: BIO_MAX }}
      />
    </CardFormScreen>
  );
}
