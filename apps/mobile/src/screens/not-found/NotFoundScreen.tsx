import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { upperFirst } from 'lodash';
import { useTranslations } from 'use-intl';
import { Button } from '../../components/ui/Button';
import { Text } from '../../components/ui/text';
import tw from '../../lib/tw';

const NotFoundScreen = () => {
  const t = useTranslations();
  const router = useRouter();
  // A link that opened the app straight onto this screen leaves nothing to go back to.
  const canGoBack = router.canGoBack();
  return (
    <>
      <Stack.Screen options={{ title: upperFirst(t('pages.errors.404.label')) }} />
      <SafeAreaView edges={['bottom']} style={tw`flex-1 items-center justify-center gap-4 px-8`}>
        <Text variant="heading" style={tw`text-center`}>
          {upperFirst(t('pages.errors.404.description'))}
        </Text>
        <Button onPress={() => (canGoBack ? router.back() : router.replace('/'))}>
          {upperFirst(t(canGoBack ? 'common.messages.back' : 'common.messages.home'))}
        </Button>
      </SafeAreaView>
    </>
  );
};

export default NotFoundScreen;
