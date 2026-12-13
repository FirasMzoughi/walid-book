import type { Locale } from "./i18n";

/**
 * The public privacy policy and terms of use, in the three languages of the site.
 * Google requires the privacy policy (and a public home page) before the sign-in app can be
 * published. Keep it true to what the code does: if the site starts collecting something new,
 * say so here and change UPDATED.
 */

export const UPDATED = "2026-12-13";

export type LegalSection = { title: string; body: string[] };
export type LegalDoc = { intro: string; sections: LegalSection[] };

const LIMITED_USE_EN =
  "Use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.";

const privacy: Record<Locale, LegalDoc> = {
  ar: {
    intro:
      "توضّح هذه الصفحة ما يجمعه موقع «مكتبة الأستاذ وليد الرقمية» (maktabatwalid.com) من بيانات، ولماذا، وكيف نحميها. الموقع يبيع كتبًا رقمية للتعليم الابتدائي تُقرأ على الإنترنت.",
    sections: [
      {
        title: "البيانات التي نجمعها",
        body: [
          "عند الدخول بحساب Google نتلقّى فقط: اسمك، وعنوان بريدك الإلكتروني، وتأكيدًا بأن البريد موثَّق. لا نرى كلمة سر Google، ولا نصل إلى Gmail أو Drive أو جهات الاتصال أو أي بيانات أخرى في حسابك.",
          "نحفظ أيضًا ما تفعله في الموقع: الكتب التي طلبتها وحالة كل طلب وسعره وتاريخه، والكتب المفتوحة لحسابك.",
          "إن راسلتنا أو اتصلت بنا للدفع، نحتفظ بما يلزم لإتمام طلبك فقط.",
        ],
      },
      {
        title: "كيف نستعمل هذه البيانات",
        body: [
          "لإنشاء حسابك وإدخالك إلى الموقع، ولمعالجة طلبات الكتب وفتحها لك بعد الدفع، وللتواصل معك بخصوص طلباتك.",
          "لا نبيع بياناتك، ولا نشاركها مع أي جهة لأغراض إشهارية، ولا نستعملها لأي غرض آخر.",
          "يلتزم استعمالنا للمعلومات الواردة من واجهات Google بسياسة بيانات مستخدمي خدمات Google API، بما فيها شروط الاستعمال المحدود (Limited Use).",
          LIMITED_USE_EN,
        ],
      },
      {
        title: "ملفات تعريف الارتباط (Cookies)",
        body: [
          "نستعمل ملفات ضرورية فقط: «session» لإبقائك متصلًا (تنتهي بعد 7 أيام)، و«google_verifier» مؤقتًا أثناء الدخول، و«lang» و«theme» لحفظ اللغة والوضع الليلي.",
          "لا يوجد في الموقع إشهار، ولا أدوات تتبّع، ولا إحصائيات من أطراف أخرى.",
        ],
      },
      {
        title: "أين تُحفظ البيانات",
        body: [
          "تُحفظ قاعدة البيانات وملفات الكتب لدى Supabase، ويعمل الموقع على Google Cloud. كل الاتصالات مشفّرة (HTTPS)، وملفات الكتب لا تُرسل كاملة إلى المتصفح.",
          "يصل إلى البيانات مدير الموقع وحده.",
        ],
      },
      {
        title: "مدة الحفظ وحقوقك",
        body: [
          "نحتفظ ببياناتك ما دام حسابك موجودًا. يمكنك تعديل اسمك من صفحة «حسابي»، وطلب نسخة من بياناتك أو حذف حسابك وكل بياناته بمراسلتنا، ونقوم بذلك في أقرب وقت.",
          "يمكنك أيضًا سحب إذن الموقع من حساب Google في أي وقت: myaccount.google.com/permissions.",
        ],
      },
      {
        title: "الأطفال",
        body: [
          "الموقع موجّه للأولياء والمعلّمين. ينشئ الوليّ الحساب ويدير الشراء، ولا نجمع أي بيانات عن الطفل.",
        ],
      },
      {
        title: "تغيير هذه السياسة",
        body: ["إن غيّرنا هذه السياسة ننشر النص الجديد في هذه الصفحة مع تاريخ التحديث."],
      },
    ],
  },
  fr: {
    intro:
      "Cette page explique quelles données le site « La bibliothèque numérique du professeur Walid » (maktabatwalid.com) collecte, pourquoi, et comment nous les protégeons. Le site vend des livres numériques pour l’école primaire, lus en ligne.",
    sections: [
      {
        title: "Données collectées",
        body: [
          "Lors de la connexion avec Google, nous recevons uniquement : votre nom, votre adresse e-mail et la confirmation que cette adresse est vérifiée. Nous ne voyons jamais votre mot de passe Google et n’accédons ni à Gmail, ni à Drive, ni à vos contacts.",
          "Nous enregistrons aussi votre activité sur le site : les livres demandés, l’état, le prix et la date de chaque demande, et les livres ouverts pour votre compte.",
          "Si vous nous écrivez ou nous appelez pour un paiement, nous gardons seulement ce qui est nécessaire pour traiter votre demande.",
        ],
      },
      {
        title: "Utilisation des données",
        body: [
          "Créer votre compte et vous connecter, traiter vos demandes de livres et les ouvrir après paiement, et vous contacter au sujet de vos demandes.",
          "Nous ne vendons pas vos données, ne les partageons avec personne à des fins publicitaires et ne les utilisons à aucune autre fin.",
          LIMITED_USE_EN,
        ],
      },
      {
        title: "Cookies",
        body: [
          "Uniquement des cookies nécessaires : « session » pour rester connecté (7 jours), « google_verifier » temporairement pendant la connexion, « lang » et « theme » pour la langue et le mode sombre.",
          "Aucune publicité, aucun traceur, aucune statistique de tiers.",
        ],
      },
      {
        title: "Hébergement",
        body: [
          "La base de données et les fichiers des livres sont hébergés chez Supabase ; le site tourne sur Google Cloud. Toutes les connexions sont chiffrées (HTTPS).",
          "Seul l’administrateur du site a accès aux données.",
        ],
      },
      {
        title: "Conservation et droits",
        body: [
          "Vos données sont conservées tant que votre compte existe. Vous pouvez modifier votre nom dans « Mon compte », et demander une copie de vos données ou la suppression de votre compte en nous écrivant.",
          "Vous pouvez aussi retirer l’accès du site à votre compte Google à tout moment : myaccount.google.com/permissions.",
        ],
      },
      {
        title: "Enfants",
        body: ["Le site s’adresse aux parents et aux enseignants. Le parent crée le compte et gère les achats ; nous ne collectons aucune donnée sur l’enfant."],
      },
      {
        title: "Modifications",
        body: ["Toute modification de cette politique sera publiée sur cette page avec sa date."],
      },
    ],
  },
  en: {
    intro:
      "This page explains what data “Mr. Walid's Digital Library” (maktabatwalid.com) collects, why, and how we protect it. The site sells digital primary-school books that are read online.",
    sections: [
      {
        title: "Data we collect",
        body: [
          "When you sign in with Google we receive only your name, your email address and confirmation that the address is verified. We never see your Google password and have no access to Gmail, Drive, contacts or any other data in your account.",
          "We also store your activity on the site: the books you requested, the status, price and date of each request, and the books opened for your account.",
          "If you write or call us about a payment, we keep only what is needed to complete your request.",
        ],
      },
      {
        title: "How we use it",
        body: [
          "To create your account and sign you in, to process your book requests and open the books after payment, and to contact you about your requests.",
          "We do not sell your data, share it with anyone for advertising, or use it for any other purpose.",
          LIMITED_USE_EN,
        ],
      },
      {
        title: "Cookies",
        body: [
          "Only necessary cookies: “session” keeps you signed in (7 days), “google_verifier” is used briefly during sign-in, “lang” and “theme” remember your language and dark mode.",
          "No advertising, no trackers, no third-party analytics.",
        ],
      },
      {
        title: "Where data is stored",
        body: [
          "The database and the book files are hosted by Supabase; the site runs on Google Cloud. All connections are encrypted (HTTPS).",
          "Only the site's administrator has access to the data.",
        ],
      },
      {
        title: "Retention and your rights",
        body: [
          "We keep your data while your account exists. You can change your name on “My account”, and ask for a copy of your data or for your account and all its data to be deleted by writing to us.",
          "You can also remove the site's access to your Google account at any time: myaccount.google.com/permissions.",
        ],
      },
      {
        title: "Children",
        body: ["The site is meant for parents and teachers. The parent creates the account and handles purchases; we collect no data about the child."],
      },
      {
        title: "Changes",
        body: ["If this policy changes, the new text is published on this page with its date."],
      },
    ],
  },
};

const terms: Record<Locale, LegalDoc> = {
  ar: {
    intro: "باستعمالك موقع «مكتبة الأستاذ وليد الرقمية» (maktabatwalid.com) فأنت توافق على الشروط التالية.",
    sections: [
      {
        title: "الخدمة",
        body: [
          "يعرض الموقع كتبًا رقمية للتعليم الابتدائي تُقرأ على الموقع نفسه، من الحاسوب أو الهاتف أو اللوحة. لا يمكن تحميل الكتب أو طباعتها.",
        ],
      },
      {
        title: "الحساب",
        body: [
          "يكون الدخول بحساب Google فقط. أنت مسؤول عن حسابك وعمّا يحدث فيه، والحساب شخصي لا يُعار ولا يُباع.",
        ],
      },
      {
        title: "الطلب والدفع",
        body: [
          "تطلب الكتاب من الموقع، ثم تدفع بالطريقة المذكورة في صفحة الكتاب. بعد التأكّد من الدفع يوافق المدير على الطلب يدويًا، فيُفتح الكتاب في حسابك.",
          "«مدى الحياة» تعني أن الكتاب يبقى مفتوحًا في حسابك ما دام الحساب والموقع قائمَين، دون أي اشتراك أو تجديد.",
          "إن واجهت مشكلة في كتاب اشتريته، تواصل معنا لنحلّها.",
        ],
      },
      {
        title: "حقوق المؤلف",
        body: [
          "كل الكتب ومحتواها ملك لمؤلّفها، ومحميّة بحقوق المؤلف. يُمنع نسخها أو تصويرها لإعادة نشرها، أو مشاركتها، أو بيعها، أو وضعها على مواقع أو مجموعات أخرى.",
          "يحقّ للمدير إيقاف أي حساب يخالف هذه الشروط.",
        ],
      },
      {
        title: "تغيير الشروط",
        body: ["قد نعدّل هذه الشروط، وننشر النص الجديد في هذه الصفحة مع تاريخ التحديث."],
      },
    ],
  },
  fr: {
    intro: "En utilisant « La bibliothèque numérique du professeur Walid » (maktabatwalid.com), vous acceptez les conditions suivantes.",
    sections: [
      {
        title: "Le service",
        body: ["Le site propose des livres numériques pour l’école primaire, lus sur le site depuis un ordinateur, un téléphone ou une tablette. Les livres ne peuvent être ni téléchargés ni imprimés."],
      },
      {
        title: "Le compte",
        body: ["La connexion se fait uniquement avec un compte Google. Vous êtes responsable de votre compte, qui est personnel : il ne se prête ni ne se vend."],
      },
      {
        title: "Demande et paiement",
        body: [
          "Vous demandez un livre sur le site, puis payez selon le moyen indiqué sur la page du livre. Après vérification du paiement, l’administrateur valide la demande à la main et le livre s’ouvre dans votre compte.",
          "« À vie » signifie que le livre reste ouvert dans votre compte tant que le compte et le site existent, sans abonnement ni renouvellement.",
          "En cas de problème avec un livre acheté, contactez-nous.",
        ],
      },
      {
        title: "Droits d’auteur",
        body: [
          "Tous les livres et leur contenu appartiennent à leur auteur et sont protégés par le droit d’auteur. Il est interdit de les copier, de les photographier pour les republier, de les partager, de les vendre ou de les publier ailleurs.",
          "L’administrateur peut suspendre tout compte qui ne respecte pas ces conditions.",
        ],
      },
      {
        title: "Modifications",
        body: ["Ces conditions peuvent changer ; le nouveau texte est publié sur cette page avec sa date."],
      },
    ],
  },
  en: {
    intro: "By using “Mr. Walid's Digital Library” (maktabatwalid.com) you agree to the following terms.",
    sections: [
      {
        title: "The service",
        body: ["The site offers digital primary-school books that are read on the site itself, from a computer, phone or tablet. Books cannot be downloaded or printed."],
      },
      {
        title: "Your account",
        body: ["Sign-in is with a Google account only. You are responsible for your account, which is personal: it may not be lent or sold."],
      },
      {
        title: "Requests and payment",
        body: [
          "You request a book on the site, then pay by the method shown on the book's page. Once the payment is confirmed, the administrator approves the request by hand and the book opens in your account.",
          "“For life” means the book stays open in your account for as long as the account and the site exist, with no subscription or renewal.",
          "If you have a problem with a book you bought, contact us.",
        ],
      },
      {
        title: "Copyright",
        body: [
          "All books and their content belong to their author and are protected by copyright. Copying them, photographing them to republish, sharing, selling or posting them elsewhere is forbidden.",
          "The administrator may suspend any account that breaks these terms.",
        ],
      },
      {
        title: "Changes",
        body: ["These terms may change; the new text is published on this page with its date."],
      },
    ],
  },
};

export const legal = { privacy, terms };
export type LegalKind = keyof typeof legal;
