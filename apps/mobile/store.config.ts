import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import packageInfo from './package.json' with { type: 'json' };

// Loaded by `eas metadata:push` through Node's require: plain TypeScript only (no enum, no
// namespace), and Node >= 22.18 to strip the types.

type Locale = 'en-US' | 'fr-FR';

type Rating = 'NONE' | 'INFREQUENT_OR_MILD' | 'FREQUENT_OR_INTENSE';

// APP_IPHONE_DUO is accepted by the API but missing from Apple's reference and from EAS's types: EAS
// passes the key through as is.
type ScreenshotDisplayType =
  | 'APP_IPHONE_67'
  | 'APP_IPHONE_65'
  | 'APP_IPHONE_DUO'
  | 'APP_IPAD_PRO_3GEN_129';

interface LocalizedInfo {
  title: string;
  subtitle?: string;
  description?: string;
  keywords?: string[];
  releaseNotes?: string;
  promoText?: string;
  marketingUrl?: string;
  supportUrl?: string;
  privacyPolicyUrl?: string;
  screenshots?: Partial<Record<ScreenshotDisplayType, string[]>>;
}

interface StoreConfig {
  configVersion: 0;
  apple: {
    version?: string;
    copyright?: string;
    categories?: string[];
    release?: { automaticRelease?: boolean | string; phasedRelease?: boolean };
    info: Record<Locale, LocalizedInfo>;
    advisory?: Record<string, Rating | string | boolean | null>;
    review?: {
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      demoUsername?: string;
      demoPassword?: string;
      demoRequired?: boolean;
      notes?: string;
    };
  };
}

// store/release-notes/<version>/<locale>.txt, written for users (the CHANGELOG is for developers),
// else store/release-notes/default/<locale>.txt. Google Play reads the same files at upload.
const releaseNotes = (locale: Locale) => {
  const dir = join(import.meta.dirname, 'store/release-notes');
  const file = join(dir, packageInfo.version, `${locale}.txt`);
  return readFileSync(
    existsSync(file) ? file : join(dir, 'default', `${locale}.txt`),
    'utf8',
  ).trim();
};

// Laid out by `bun showcase capture --store` (apps/mobile/scripts/showcase-capture.ts).
const screenshots = (locale: Locale): LocalizedInfo['screenshots'] => {
  const of = (displayType: ScreenshotDisplayType) =>
    Array.from(
      { length: 6 },
      (_, i) => `store/apple/screenshot/${locale}/${displayType}/screenshot_${i + 1}.jpg`,
    );
  return {
    APP_IPHONE_67: of('APP_IPHONE_67'),
    APP_IPHONE_65: of('APP_IPHONE_65'),
    APP_IPHONE_DUO: of('APP_IPHONE_DUO'),
    APP_IPAD_PRO_3GEN_129: of('APP_IPAD_PRO_3GEN_129'),
  };
};

// An unset GitHub secret is an empty string: `undefined` leaves the field out of the request,
// so App Store Connect keeps its current value instead of clearing it.
const secret = (name: string) => process.env[name] || undefined;

const config: StoreConfig = {
  configVersion: 0,
  apple: {
    version: packageInfo.version,
    copyright: `${new Date().getFullYear()} Recomend`,
    categories: ['SOCIAL_NETWORKING', 'ENTERTAINMENT'],
    // Submitted for review by CI, released by hand once the TestFlight build checks out.
    release: {
      automaticRelease: false,
    },
    info: {
      'en-US': {
        title: 'Recomend',
        subtitle: 'Another way to discover cinema',
        description: [
          'Tired of pretending you remember the movie a friend recommended to you? Recomend has your back!',
          '',
          'Recomend is an app designed to discover, recommend, and organize audiovisual works. Building a different and high-quality app in this space feels like a mission of public interest today, as content consumption is increasingly driven by multinational companies that steer users through algorithms and commercial partnerships.',
          '',
          'Our goal is simple: strengthen word of mouth by giving it the best possible digital support. This human-centered approach, built around real relationships, feels healthier and more honest — for both audiences and cinema.',
          '',
          'Features:',
          '-\tRate, like, and review movies and TV shows',
          '-\tRecommend titles to your friends',
          '-\tSave what you want to watch in your watchlist',
          '-\tCreate unlimited playlists',
          '-\tShare your playlists with friends',
          '-\tCreate collaborative playlists*',
          '-\tShare movies to Instagram Stories',
          '-\tCustomize your Instagram Stories*',
          '-\tFollow the activity of users you follow',
          '-\tFollow cinema professionals*',
          '-\tDiscover movies through our cinema map',
          '*Premium features (4€/month to support us)',
          '',
          'Don’t hesitate to share your feedback — Recomend is meant to grow with you.',
          '',
          'Terms of Use: https://recomend.app/legal/terms-of-use',
        ].join('\n'),
        keywords: [
          'social network',
          'cinema',
          'movie',
          'film',
          'series',
          'recommendation',
          'review',
          'watchlist',
          'playlist',
          'friends',
          'discovery',
        ],
        releaseNotes: releaseNotes('en-US'),
        marketingUrl: 'https://recomend.app',
        supportUrl: 'https://help.recomend.app',
        privacyPolicyUrl: 'https://recomend.app/legal/privacy-policy',
        screenshots: screenshots('en-US'),
      },
      'fr-FR': {
        // Non-breaking spaces (U+00A0) before ? ! : as French typography wants: keep them.
        title: 'Recomend',
        subtitle: 'Découvrez le cinéma autrement',
        description: [
          'Marre de faire semblant de te souvenir du film qu’un·e ami·e t’a conseillé ? Recomend te couvre !',
          '',
          'Recomend est une application pensée pour découvrir, recommander et organiser tes œuvres audiovisuelles. Créer une application différente et performante dans ce domaine nous semble aujourd’hui être une mission d’intérêt général tant la consommation de contenu est de plus en plus régie par des multinationales qui orientent leurs utilisateurs par le biais d’algorithmes ou de partenariats commerciaux. ',
          '',
          'Notre objectif est simple : renforcer le bouche-à-oreille en lui offrant le meilleur support numérique possible. Cette approche centrée sur l’humain et ses relations nous semble être plus saine et plus honnête pour les spectateur·rices comme pour le cinéma.',
          '',
          'Fonctionnalités :',
          '-\tNote, like, critique des films et séries',
          '-\tRecommande des œuvres à tes ami·es',
          '-\tAjoute tes envies dans ta watchlist',
          '-\tCrée un nombre illimité de playlists et ',
          '-\tPartage tes playlists avec tes ami·es',
          '-\tCrée des playlists collaboratives*',
          '-\tPartage des films en story Instagram',
          '-\tPersonnalise tes stories Instagram*',
          '-\tSuis les activités des utilisateur·rices que tu suis',
          '-\tSuis les activités des professionnel·les du cinéma*',
          '-\tDécouvre des films au sein de notre carte du cinéma',
          '*Fonctionnalités accessibles aux membres premium (4€/mois pour nous soutenir)',
          '',
          'N’hésite pas à nous faire des retours sur l’application, l’idée est de faire vivre Recomend ensemble.',
          '',
          "Conditions Générales d'Utilisation : https://recomend.app/fr-FR/legal/terms-of-use",
        ].join('\n'),
        keywords: [
          'réseau social',
          'cinéma',
          'film',
          'série',
          'recommandation',
          'avis',
          'watchlist',
          'playlist',
          'amis',
          'découverte',
        ],
        releaseNotes: releaseNotes('fr-FR'),
        marketingUrl: 'https://recomend.app/fr-FR',
        supportUrl: 'https://help.recomend.app/fr',
        privacyPolicyUrl: 'https://recomend.app/fr-FR/legal/privacy-policy',
        screenshots: screenshots('fr-FR'),
      },
    },
    advisory: {
      ageRatingOverride: 'NONE',
      ageRatingOverrideV2: 'NONE',
      koreaAgeRatingOverride: 'NONE',
      kidsAgeBand: null,
      alcoholTobaccoOrDrugUseOrReferences: 'INFREQUENT_OR_MILD',
      contests: 'NONE',
      gambling: false,
      gamblingSimulated: 'NONE',
      gunsOrOtherWeapons: 'INFREQUENT_OR_MILD',
      horrorOrFearThemes: 'NONE',
      lootBox: false,
      matureOrSuggestiveThemes: 'INFREQUENT_OR_MILD',
      medicalOrTreatmentInformation: 'NONE',
      profanityOrCrudeHumor: 'INFREQUENT_OR_MILD',
      sexualContentGraphicAndNudity: 'NONE',
      sexualContentOrNudity: 'INFREQUENT_OR_MILD',
      unrestrictedWebAccess: false,
      violenceCartoonOrFantasy: 'INFREQUENT_OR_MILD',
      violenceRealistic: 'INFREQUENT_OR_MILD',
      violenceRealisticProlongedGraphicOrSadistic: 'NONE',
      advertising: false,
      ageAssurance: false,
      developerAgeRatingInfoUrl: null,
      healthOrWellnessTopics: false,
      messagingAndChat: true,
      parentalControls: false,
      userGeneratedContent: true,
    },
    review: {
      firstName: 'Loup',
      lastName: 'Quehec',
      email: 'loup@recomend.app',
      phone: secret('APP_STORE_REVIEW_PHONE'),
      demoUsername: 'guest@recomend.app',
      demoPassword: secret('APP_STORE_REVIEW_DEMO_PASSWORD'),
      demoRequired: true,
      notes: [
        'Recomend is licensed under the TMDB Commercial Plan, which covers the movie and TV metadata, posters and trailer links shown in the app. The TMDB attribution is under Settings > About > Data.',
        '',
        'Sign in with the demo account above to review the social features: recommendations, playlists, reviews and the activity feed.',
      ].join('\n'),
    },
  },
};

export default config;
