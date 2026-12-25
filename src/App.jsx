import React, { useState, useEffect, useMemo } from 'react';
import {
  GraduationCap, Sun, Moon, LogOut, Send, X, Sigma, MessageSquare,
  ShieldCheck, KeyRound
} from 'lucide-react';

const ADMIN_EMAIL = 'abodcheb@gmail.com';
const ADMIN_SEND_ENDPOINT = '/api/send-admin-credentials';

function generateStrongPassword(length = 14) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  let pass = '';
  for (let i = 0; i < length; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
}

// ============================================================================
// 1. KATEX LOADER & MATH RENDERER COMPONENT
// ============================================================================

const useKaTeXLoader = () => {
  const [loaded, setLoaded] = useState(typeof window !== 'undefined' && !!window.katex);

  useEffect(() => {
    if (window.katex) {
      setLoaded(true);
      return;
    }

    if (!document.getElementById('hub-fonts')) {
      const link = document.createElement('link');
      link.id = 'hub-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);
    }

    if (!document.getElementById('katex-css')) {
      const css = document.createElement('link');
      css.id = 'katex-css';
      css.rel = 'stylesheet';
      css.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';
      document.head.appendChild(css);
    }

    if (!document.getElementById('katex-js')) {
      const script = document.createElement('script');
      script.id = 'katex-js';
      script.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js';
      script.async = true;
      script.onload = () => setLoaded(true);
      document.head.appendChild(script);
    } else {
      const timer = setInterval(() => {
        if (window.katex) {
          setLoaded(true);
          clearInterval(timer);
        }
      }, 100);
      return () => clearInterval(timer);
    }
  }, []);

  return loaded;
};

const MathText = ({ text = '', className = '', dir = 'auto' }) => {
  const katexReady = useKaTeXLoader();

  const renderedParts = useMemo(() => {
    if (!text) return [];
    const regex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: text.slice(lastIndex, match.index) });
      }
      const token = match[0];
      if (token.startsWith('$$') && token.endsWith('$$')) {
        parts.push({ type: 'block', content: token.slice(2, -2).trim() });
      } else {
        parts.push({ type: 'inline', content: token.slice(1, -1).trim() });
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push({ type: 'text', content: text.slice(lastIndex) });
    }

    return parts;
  }, [text]);

  return (
    <span dir={dir} className={`leading-relaxed ${className}`}>
      {renderedParts.map((part, idx) => {
        if (part.type === 'text') {
          return <span key={idx}>{part.content}</span>;
        }
        if (katexReady && window.katex) {
          try {
            const html = window.katex.renderToString(part.content, {
              displayMode: part.type === 'block',
              throwOnError: false,
              strict: false,
            });
            return (
              <span
                key={idx}
                dir="ltr"
                className={part.type === 'block' ? 'block my-3 overflow-x-auto text-center py-2 px-3 rounded-lg bg-slate-100/70 dark:bg-slate-800/70' : 'inline-block mx-0.5 align-middle'}
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          } catch {
            return <code key={idx} dir="ltr" className="text-indigo-600 dark:text-indigo-400">{part.content}</code>;
          }
        }
        return <code key={idx} dir="ltr" className="text-indigo-600 dark:text-indigo-400 font-mono text-sm">{part.content}</code>;
      })}
    </span>
  );
};

// ============================================================================
// 2. GEMINI API HELPER (WITH EXPONENTIAL BACKOFF)
// ============================================================================

const callGeminiAPI = async ({ prompt, systemInstruction }) => {
  const apiKey = '';
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
  };

  let delay = 1000;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        if (response.status === 429 && attempt < 3) {
          await new Promise((r) => setTimeout(r, delay));
          delay *= 2;
          continue;
        }
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
      throw new Error('Empty response');
    } catch {
      if (attempt === 3) {
        return '⚠️ عذراً، تعذّر الاتصال بالخادم الذكي حالياً (تأكد من الاتصال أو مفتاح API). إليك تلميح سريع بناءً على محتوى المقرر: راجع التعريفات الأساسية والنظريات المرتبطة بسؤالك في قسم الشرح التفصيلي والأمثلة المحلولة.';
      }
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }
};

// ============================================================================
// 3. AUTHENTIC UNIVERSITY CONTENT — ANALYSIS 1 (OUARGLA) & MODÉLISATION
// ============================================================================

const INITIAL_MODULES = [
  {
    id: 'analysis-1',
    title: 'Analys 1',
    titleAr: 'التحليل الرياضي 1',
    titleFr: 'Analyse 1',
    university: 'University of Kasdi Merbah Ouargla — First Year Engineer of Computer Science (M. Benattia)',
    description: 'المقرر الرسمي الكامل لوحدة التحليل 1: الأعداد الحقيقية، الأعداد المركبة، المتتاليات، الدوال الحقيقية، والاشتقاق مع جميع سلاسل الأعمال الموجهة (TD 1–4).',
    color: 'indigo',
    icon: 'sigma',
    chapters: [
      {
        id: 'ch1',
        number: 1,
        title: 'The Field of Real Numbers',
        titleAr: 'حقل الأعداد الحقيقية',
        titleFr: 'Le corps des nombres réels',
        sourcePdf: 'chapter 1.pdf',
        tdPdf: 'TD 1.pdf',
        intro: {
          overview: 'يهدف هذا الفصل إلى تقديم مجموعة الأعداد الحقيقية $\\mathbb{R}$ (The set of real numbers) بشكل بديهي ومنظم، بدءاً من الأعداد الناطقة وغير الناطقة وصولاً إلى خاصية الحد الأعلى (Supremum) وخاصية أرخميدس.',
          whyStudy: 'بدون فهم بنية $\\mathbb{R}$ وترتيبها الكامل وخاصية الكثافة، لا يمكننا تعريف النهايات (Limits) أو الاستمرارية (Continuity) أو المتتاليات (Sequences) بدقة جامعية.',
          importance: 'يمثل هذا الفصل حجر الأساس (Foundation) لجميع فصول التحليل الرياضي 1 والتحليل 2.',
          prerequisites: ['مبادئ المنطق الرياضي (Logic & Quantifiers)', 'المجموعات الأساسية $\\mathbb{N}, \\mathbb{Z}, \\mathbb{Q}$', 'البرهان بالخلف (Proof by contradiction)'],
          objectives: [
            'التمييز بين الأعداد الناطقة (Rational) وغير الناطقة (Irrational) والبرهان على لا نسبية $\\sqrt{2}$.',
            'استخدام بديهيات الحقل التبديلي (Commutative field) وعلاقة الترتيب الكلي على $\\mathbb{R}$.',
            'حساب الجزء الصحيح $E(x)$ والجزء الكسري $\\{x\\}$ وتطبيق متراجحة المثلث.',
            'إيجاد القيمة العظمى $\\max$، الصغرى $\\min$، الحد الأعلى $\\sup$، والحد الأدنى $\\inf$ للمجموعات الجزئية.'
          ]
        },
        sections: [
          {
            id: 'ch1-s1',
            title: '1. Rational and Irrational Numbers',
            titleAr: 'الأعداد الناطقة وغير الناطقة',
            titleFr: 'Nombres rationnels et irrationnels',
            content: `نُعرّف مجموعة الأعداد الناطقة (Rational Numbers - Nombres rationnels) بأنها:
$$\\mathbb{Q} = \\left\\{ r = \\frac{p}{q} \\;:\\; p \\in \\mathbb{Z},\\; q \\in \\mathbb{N}^* \\right\\}$$
حيث $\\mathbb{N}^* = \\mathbb{N} \\setminus \\{0\\}$.

**الأعداد العشرية (Decimal numbers):** هي أعداد تُكتب من الشكل $\\frac{a}{10^n}$ حيث $a \\in \\mathbb{Z}$ و $n \\in \\mathbb{N}$.

**الخاصية الأساسية (Proposition 1):** يكون العدد ناطقاً إذا وفقط إذا قبل كتابة عشرية **منتهية** أو **دورية** (periodic decimal writing).

**الأعداد غير الناطقة (Irrational numbers):** هي الأعداد الحقيقية التي لا يمكن كتابتها على شكل $\\frac{p}{q}$، مثل $\\sqrt{2}$، $\\pi$، و $e = \\exp(1)$.`,
            example: {
              question: 'أثبت أن العدد الدوري $x = 1.234234\\ldots$ ينتمي إلى $\\mathbb{Q}$.',
              given: 'لدينا $x = 1.234234\\ldots$ بفترة تكرار طولها 3 أرقام.',
              required: 'كتابة $x$ على شكل كسر $\\frac{p}{q}$ حيث $p \\in \\mathbb{Z}$ و $q \\in \\mathbb{Z}^*$.',
              steps: [
                'نضرب الطرفين في $10^3 = 1000$ لإزاحة الفاصلة بمقدار دورة كاملة: $1000x = 1234.234234\\ldots$',
                'نطرح المعادلة الأولى من الثانية للتخلص من الجزء العشري اللانهائي: $1000x - x = 1234 - 1$',
                'نحصل على $999x = 1233$، ومنه $x = \\frac{1233}{999}$.'
              ],
              answer: '$x = \\frac{1233}{999} = \\frac{137}{111} \\in \\mathbb{Q}$',
              why: 'الضرب في $10^k$ (حيث $k$ طول الدور) يحاذي الأرقام المتكررة بعد الفاصلة فتُحذف تماماً عند الطرح.'
            },
            commonMistake: 'الخطأ الشائع هو الاعتقاد أن $\\sqrt{2} = 1.414$ هو عدد ناطق؛ في الحقيقة $1.414$ هو مجرد قيمة تقريبية عشرية لـ $\\sqrt{2}$.',
            quiz: {
              question: 'أيّ من الأعداد التالية ينتمي إلى مجموعة الأعداد غير الناطقة $\\mathbb{R} \\setminus \\mathbb{Q}$؟',
              options: ['$0.252525\\ldots$', '$\\frac{-7}{10}$', '$\\sqrt{2}$', '$1.234$'],
              correct: 2,
              explanation: 'كل عدد له كتابة عشرية منتهية أو دورية هو عدد ناطق، بينما $\\sqrt{2}$ عدد غير ناطق.'
            }
          },
          {
            id: 'ch1-s2',
            title: '2. Properties of ℝ, Order & Archimedean Property',
            titleAr: 'خواص ℝ وعلاقة الترتيب وخاصية أرخميدس',
            titleFr: 'Propriétés de ℝ, relation d\'ordre et Archimède',
            content: `تُشكّل $(\\mathbb{R}, +, \\times)$ **حقلاً تبديلياً (Commutative Field - Corps commutatif)**، وهي مزودة بعلاقة ترتيب كلي $\\le$ تحقق:
- **الانعكاس (Reflexivity):** $\\forall a \\in \\mathbb{R},\\; a \\le a$.
- **ضد التناظر (Antisymmetry):** $a \\le b \\land b \\le a \\Rightarrow a = b$.
- **التعدي (Transitivity):** $a \\le b \\land b \\le c \\Rightarrow a \\le c$.

**المستقيم الحقيقي الموسّع (Completed real line):** $\\overline{\\mathbb{R}} = \\mathbb{R} \\cup \\{-\\infty, +\\infty\\}$.

**خاصية أرخميدس (Archimedean property):**
$$\\forall x \\in \\mathbb{R},\\; \\exists n \\in \\mathbb{N},\\; n > x$$

**الجزء الصحيح (Integer part - Partie entière):** لكل $x \\in \\mathbb{R}$ يوجد عدد صحيح نسبي وحيد $E(x)$ (يُرمز له أيضاً $[x]$) يحقق:
$$E(x) \\le x < E(x) + 1$$
والجزء الكسري (Fractional part) هو $\\{x\\} = x - E(x)$ حيث $0 \\le \\{x\\} < 1$.`,
            example: {
              question: 'احسب $E(-3.5)$ والجزء الكسري $\\{-3.5\\}$.',
              given: '$x = -3.5$.',
              required: 'إيجاد $E(-3.5)$ و $\\{-3.5\\}$.',
              steps: [
                'نبحث عن أكبر عدد صحيح أصغر من أو يساوي $-3.5$.',
                'بما أن $-4 \\le -3.5 < -3$، فإن $E(-3.5) = -4$.',
                'الجزء الكسري: $\\{-3.5\\} = -3.5 - (-4) = 0.5$.'
              ],
              answer: '$E(-3.5) = -4$ و $\\{-3.5\\} = 0.5$',
              why: 'الجزء الصحيح دائماً يقع إلى يسار العدد على مستقيم الأعداد، وليس مجرد حذف الفاصلة!'
            },
            commonMistake: 'الخطأ الأكثر شيوعاً هو كتابة $E(-3.5) = -3$؛ تذكّر أن $-3 > -3.5$ وهذا يخالف الشرط $E(x) \\le x$.',
            quiz: {
              question: 'ما قيمة $E(-2.1) + E(2.1)$؟',
              options: ['$0$', '$-1$', '$1$', '$-2$'],
              correct: 1,
              explanation: 'لدينا $E(-2.1) = -3$ و $E(2.1) = 2$، إذن المجموع يساوي $-3 + 2 = -1$.'
            }
          },
          {
            id: 'ch1-s3',
            title: '3. Absolute Value & Density of ℚ in ℝ',
            titleAr: 'القيمة المطلقة وكثافة ℚ في ℝ',
            titleFr: 'Valeur absolue et densité de ℚ dans ℝ',
            content: `نُعرّف **القيمة المطلقة (Absolute value - Valeur absolue)** بـ:
$$|x| = \\begin{cases} x & \\text{if } x \\ge 0 \\\\ -x & \\text{if } x < 0 \\end{cases}$$
**متراجحة المثلث (Triangle inequality):**
$$|x + y| \\le |x| + |y| \\qquad \\text{و} \\qquad ||x| - |y|| \\le |x - y|$$
وتمثل $|x - y|$ هندسياً المسافة بين العددين $x$ و $y$.

**الكثافة (Density - Densité):** نقول إن $D \\subset \\mathbb{R}$ كثيفة في $\\mathbb{R}$ إذا وفقط إذا:
$$\\forall a, b \\in \\mathbb{R},\\; a < b \\Rightarrow \\exists d \\in D,\\; a < d < b$$
**مبرهنة 1:** كل من $\\mathbb{Q}$ و $\\mathbb{R} \\setminus \\mathbb{Q}$ كثيفة في $\\mathbb{R}$؛ أي أن كل مجال مفتوح غير خالٍ يحتوي على ما لا نهاية من الأعداد الناطقة وغير الناطقة.`,
            example: {
              question: 'حل المعادلة $|x - 2| < 3$ وعبّر عن الحل بمجال.',
              given: '$|x - 2| < 3$.',
              required: 'إيجاد مجموعة قيم $x \\in \\mathbb{R}$.',
              steps: [
                'نستخدم الخاصية: $|x - a| < r \\iff a - r < x < a + r$.',
                'هنا $a = 2$ و $r = 3$، إذن $2 - 3 < x < 2 + 3$.',
                'نبسط: $-1 < x < 5$.'
              ],
              answer: '$x \\in ]-1, 5[$',
              why: 'المسافة بين $x$ و $2$ أصغر تماماً من $3$ تعني أن $x$ يقع داخل القرص المفتوح مركزه $2$ ونصف قطره $3$.'
            },
            commonMistake: 'نسيان أن $\\sqrt{x^2} = |x|$ وليس $x$ عند العمل مع أعداد سالبة.',
            quiz: {
              question: 'ماذا تساوي $\\sqrt{(-5)^2}$؟',
              options: ['$-5$', '$5$', '$\\pm 5$', '$25$'],
              correct: 1,
              explanation: 'بما أن $\\sqrt{x^2} = |x|$، فإن $\\sqrt{(-5)^2} = |-5| = 5$.'
            }
          },
          {
            id: 'ch1-s4',
            title: '4. Bounded Sets, Supremum & Infimum',
            titleAr: 'المجموعات المحدودة والحد الأعلى والحد الأدنى',
            titleFr: 'Ensembles bornés, borne supérieure et inférieure',
            content: `لتكن $A \\subset \\mathbb{R}$ غير خالية:
- **حاجز من الأعلى (Majorant / Upper bound):** $M \\in \\mathbb{R}$ بحيث $\\forall x \\in A,\\; x \\le M$.
- **حاجز من الأسفل (Minorant / Lower bound):** $m \\in \\mathbb{R}$ بحيث $\\forall x \\in A,\\; x \\ge m$.
- **الحد الأعلى (Supremum):** $\\sup A$ هو **أصغر الحواجز من الأعلى**.
- **الحد الأدنى (Infimum):** $\\inf A$ هو **أكبر الحواجز من الأسفل**.
- **القيمة العظمى / الصغرى ($\\max / \\min$):** إذا انتمى $\\sup A$ إلى $A$ يُسمى $\\max A$.

**خاصية التوصيف بـ $\\varepsilon$ (Proposition 8):**
$$M = \\sup A \\iff \\begin{cases} \\forall x \\in A,\\; x \\le M \\\\ \\forall \\varepsilon > 0,\\; \\exists s \\in A,\\; s > M - \\varepsilon \\end{cases}$$`,
            example: {
              question: 'أوجد $\\sup A, \\inf A, \\max A, \\min A$ للمجموعة $A = [0, 1[$.',
              given: '$A = [0, 1[$.',
              required: 'تحديد الحدود العلوية والسفلية وإن كانت تنتمي إلى $A$.',
              steps: [
                'الحواجز من الأعلى هي $[1, +\\infty[$، أصغرها $1$ إذن $\\sup A = 1$.',
                'بما أن $1 \\notin A$، فلا توجد قيمة عظمى $\\max A$.',
                'الحواجز من الأسفل هي $]-\\infty, 0]$، أكبرها $0$ إذن $\\inf A = 0$.',
                'بما أن $0 \\in A$، فإن $\\min A = 0$.'
              ],
              answer: '$\\sup A = 1$, $\\max A$ غير موجود، $\\inf A = \\min A = 0$.',
              why: 'الحد الأعلى موجود للمجموعة المحدودة من الأعلى حتى لو لم يكن عنصراً منها.'
            },
            commonMistake: 'الخلط بين $\\sup A$ و $\\max A$؛ تذكّر دائماً أن $\\max A$ يشترط الانتماء إلى المجموعة $A$.',
            quiz: {
              question: 'بالنسبة للمجموعة $A = ]0, 1]$، أي العبارات التالية صحيحة؟',
              options: ['$\\min A = 0$', '$\\inf A = 0$ و $\\min A$ غير موجود', '$\\sup A$ غير موجود', '$\\max A$ غير موجود'],
              correct: 1,
              explanation: 'أكبر حاجز سفلي هو $0$ لكن $0 \\notin ]0, 1]$، لذلك $\\inf A = 0$ ولا يوجد $\\min A$.'
            }
          }
        ],
        theorems: [
          {
            name: 'Proposition 2: Irrationality of √2',
            hypotheses: 'نفترض جدلاً (Proof by contradiction) أن $\\sqrt{2} \\in \\mathbb{Q}$.',
            conclusion: '$\\sqrt{2} \\notin \\mathbb{Q}$.',
            arabicMeaning: 'لا يوجد كسر غير قابل للاختزال مربعه يساوي $2$.',
            proofSteps: [
              'نكتب $\\sqrt{2} = \\frac{p}{q}$ حيث $p, q \\in \\mathbb{N}^*$ و $\\gcd(p, q) = 1$ (كسر مختزل).',
              'بتربيع الطرفين: $p^2 = 2q^2$، إذن $p^2$ زوجي وبالتالي $p$ زوجي، نكتب $p = 2k$.',
              'بالتعويض: $4k^2 = 2q^2 \\implies q^2 = 2k^2$، إذن $q$ زوجي أيضاً.',
              'هذا يتناقض مع فرض أن $\\gcd(p, q) = 1$ (لأن 2 قاسم مشترك). إذن $\\sqrt{2} \\notin \\mathbb{Q}$.'
            ],
            application: 'تُستخدم لإثبات كثافة الأعداد غير الناطقة: بين أي عددين ناطقين $r < r\'$ يوجد العدد غير الناطق $x = r + \\frac{\\sqrt{2}}{2}(r\' - r)$.'
          },
          {
            name: 'Proposition 9 & 10: Properties of Supremum and Infimum',
            hypotheses: '$A$ و $B$ مجموعتان جزئيتان غير خاليتين ومحدودتان من $\\mathbb{R}$.',
            conclusion: '$\\sup(-A) = -\\inf A$، $\\sup(A \\cup B) = \\max(\\sup A, \\sup B)$، $\\inf(A+B) = \\inf A + \\inf B$، $\\sup(A-B) = \\sup A - \\inf B$.',
            arabicMeaning: 'يمكن حساب الحدود العلوية والسفلية للاتحاد والمجموع والفرق مباشرة من حدود $A$ و $B$.',
            proofSteps: [
              'لكل $x \\in A$ و $y \\in B$: $\\inf A \\le x \\le \\sup A$ و $\\inf B \\le y \\le \\sup B$.',
              'بالجمع: $\\inf A + \\inf B \\le x + y \\le \\sup A + \\sup B$، مما يثبت أن $A + B$ محدودة.',
              'بالنسبة للفرق: $-\\sup B \\le -y \\le -\\inf B$، إذن بالجمع نجد أن $\\sup(A-B) = \\sup A - \\inf B$.'
            ],
            application: 'مباشرة في التمرين 16 من سلسلة TD 1.'
          }
        ],
        exercises: [
          {
            id: 'td1-ex1',
            type: 'original',
            label: 'TD 1 — Exercise 1',
            statement: 'Prove that if $x \\in \\mathbb{Q}$ and $y \\notin \\mathbb{Q}$, then $x + y \\notin \\mathbb{Q}$. Moreover, if $x \\neq 0$, then $xy \\notin \\mathbb{Q}$.',
            objective: 'التدرب على البرهان بالخلف (Proof by contradiction) في $\\mathbb{Q}$.',
            concepts: ['تعريف الحقل $\\mathbb{Q}$', 'البرهان بالخلف'],
            steps: [
              'نفترض بالخلف أن $z = x + y \\in \\mathbb{Q}$.',
              'بما أن $\\mathbb{Q}$ حقل (مغلق تحت الطرح)، فإن $y = z - x \\in \\mathbb{Q}$.',
              'هذا تناقض لأن $y \\notin \\mathbb{Q}$. إذن $x + y \\notin \\mathbb{Q}$.',
              'بالنسبة للضرب ($x \\neq 0$): لو كان $w = xy \\in \\mathbb{Q}$ لكان $y = \\frac{w}{x} \\in \\mathbb{Q}$، تناقض!'
            ],
            finalAnswer: 'النتيجتان صحيحتان بالبرهان بالخلف.'
          },
          {
            id: 'td1-ex4',
            type: 'original',
            label: 'TD 1 — Exercise 4',
            statement: 'Prove that $\\max(x, y) = \\frac{x + y + |x - y|}{2}$ and $\\min(x, y) = \\frac{x + y - |x - y|}{2}$.',
            objective: 'التعبير عن القيمة العظمى والصغرى جبرياً باستخدام القيمة المطلقة.',
            concepts: ['تعريف القيمة المطلقة $|x - y|$', 'فصل الحالات'],
            steps: [
              'الحالة 1: $x \\ge y \\implies |x - y| = x - y$.',
              'بالتعويض: $\\frac{x + y + (x - y)}{2} = \\frac{2x}{2} = x = \\max(x, y)$.',
              'الحالة 2: $x < y \\implies |x - y| = -(x - y) = y - x$.',
              'بالتعويض: $\\frac{x + y + (y - x)}{2} = \\frac{2y}{2} = y = \\max(x, y)$.'
            ],
            finalAnswer: 'القانونان محققان لجميع $x, y \\in \\mathbb{R}$.'
          },
          {
            id: 'td1-ex13',
            type: 'original',
            label: 'TD 1 — Exercise 13',
            statement: 'Let $B = \\left\\{ \\frac{1}{2} - \\frac{1}{2n} \\;:\\; n \\in \\mathbb{N}^* \\right\\}$. Prove that $\\inf B = 0$ and $\\sup B = \\frac{1}{2}$.',
            objective: 'إثبات الحد الأعلى والحد الأدنى باستخدام التوصيف بـ $\\varepsilon$.',
            concepts: ['خاصية أرخميدس', 'توصيف $\\sup$ و $\\inf$'],
            steps: [
              'لكل $n \\ge 1$: $\\frac{1}{2n} > 0 \\implies \\frac{1}{2} - \\frac{1}{2n} < \\frac{1}{2}$. إذن $\\frac{1}{2}$ حاجز علوي.',
              'ليكن $\\varepsilon > 0$. نريد إيجاد $n \\in \\mathbb{N}^*$ بحيث $\\frac{1}{2} - \\frac{1}{2n} > \\frac{1}{2} - \\varepsilon \\iff \\frac{1}{2n} < \\varepsilon \\iff n > \\frac{1}{2\\varepsilon}$.',
              'حسب خاصية أرخميدس نختار $n = E\\left(\\frac{1}{2\\varepsilon}\\right) + 1$، فنجد عنصراً من $B$ أكبر من $\\frac{1}{2} - \\varepsilon$. إذن $\\sup B = \\frac{1}{2}$.',
              'بما أن $n=1$ يعطي $0 \\in B$ ولكل $n \\ge 1$ لدينا $x_n \\ge 0$، فإن $\\inf B = \\min B = 0$.'
            ],
            finalAnswer: '$\\inf B = 0$ و $\\sup B = \\frac{1}{2}$ (ولا يوجد $\\max B$).'
          },
          {
            id: 'td1-ai-1',
            type: 'ai',
            label: 'AI-Generated Practice',
            statement: 'Let $S = \\left\\{ \\frac{3n + 2}{n + 1} \\;:\\; n \\in \\mathbb{N} \\right\\}$. Find $\\inf S, \\sup S, \\min S, \\max S$.',
            objective: 'تطبيق مباشر على طريقة التبسيط وإيجاد الحدود.',
            concepts: ['تبسيط الكسور', 'توصيف $\\sup$'],
            steps: [
              'نبسّط الحد العام: $\\frac{3n + 2}{n + 1} = \\frac{3(n+1) - 1}{n + 1} = 3 - \\frac{1}{n + 1}$.',
              'المتتالية متزايدة تماماً: عند $n=0$ نحصل على أصغر قيمة $2 \\in S \\implies \\inf S = \\min S = 2$.',
              'عندما $n \\to +\\infty$ يقترب الكسر من $0$، إذن $\\sup S = 3$ ولا يوجد $\\max S$ لأن $3 \\notin S$.'
            ],
            finalAnswer: '$\\min S = \\inf S = 2$, $\\sup S = 3$, $\\max S$ غير موجود.'
          }
        ],
        summary: {
          definitions: ['$\\mathbb{Q}$, $\\mathbb{R}$, $\\overline{\\mathbb{R}}$, $E(x)$, $\\{x\\}$, $|x|$, $\\sup A$, $\\inf A$, $\\max A$, $\\min A$.'],
          theorems: ['لا نسبية $\\sqrt{2}$، كثافة $\\mathbb{Q}$ و $\\mathbb{R}\\setminus\\mathbb{Q}$، خاصية أرخميدس، متراجحة المثلث.'],
          formulas: ['$|x-a| < r \\iff x \\in ]a-r, a+r[$', '$E(x) \\le x < E(x) + 1$', '$\\sup(A - B) = \\sup A - \\inf B$'],
          mistakes: ['كتابة $E(-3.5) = -3$ بدلاً من $-4$', 'اعتبار $\\sup A$ دائماً موجوداً في $A$']
        }
      },
      {
        id: 'ch2',
        number: 2,
        title: 'The Field of Complex Numbers ℂ',
        titleAr: 'حقل الأعداد المركبة',
        titleFr: 'Le corps des nombres complexes',
        sourcePdf: 'cha2 complex.pdf',
        tdPdf: 'TD 2.pdf',
        intro: {
          overview: 'نوسّع حقل الأعداد الحقيقية $\\mathbb{R}$ إلى حقل الأعداد المركبة $\\mathbb{C}$ بإضافة الوحدة التخيلية $i$ التي تحقق $i^2 = -1$، لحل المعادلات التربيعية ذات المميز السالب مثل $x^2 + 1 = 0$.',
          whyStudy: 'الأعداد المركبة أساسية في الهندسة، الإشارات الرقمية، الدوائر الكهربائية، وتحويل فورييه في علوم الحاسوب.',
          importance: 'يتيح التمثيل المثلثي والأسي تبسيط حساب القوى والجذور النونية والخطية (Linearization).',
          prerequisites: ['الفصل الأول: $\\mathbb{R}$', 'النسب المثلثية $\\cos \\theta, \\sin \\theta$'],
          objectives: [
            'التحويل بين الشكل الجبري والمثلثي والأسي للعدد المركب.',
            'تطبيق صيغ أولر (Euler) وصيغة موافر (De Moivre).',
            'إيجاد الجذور النونية وحل معادلات الدرجة الثانية في $\\mathbb{C}$.',
            'تفسير الانسحاب والدوران والتحاكي بالأعداد المركبة.'
          ]
        },
        sections: [
          {
            id: 'ch2-s1',
            title: '1. Algebraic & Graphical Representation',
            titleAr: 'التمثيل الجبري والهندسي',
            titleFr: 'Représentation algébrique et graphique',
            content: `نُعرّف مجموعة الأعداد المركبة بـ:
$$\\mathbb{C} = \\{ z = x + iy \\;:\\; (x, y) \\in \\mathbb{R}^2,\\; i^2 = -1 \\}$$
حيث $x = \\operatorname{Re}(z)$ الجزء الحقيقي و $y = \\operatorname{Im}(z)$ الجزء التخيلي.

في المستوي المركب $(O, \\vec{u}, \\vec{v})$، يُسمى $z = a + ib$ **لاحقة (Affix)** النقطة $M(a, b)$:
- **المرافق (Conjugate):** $\\bar{z} = a - ib$.
- **الطويلة (Modulus):** $|z| = \\sqrt{a^2 + b^2} = \\sqrt{z \\bar{z}}$.
- **العمدة (Argument):** $\\theta = \\arg(z) \\in [0, 2\\pi[$ وهي الزاوية الموجهة $(\\vec{u}, \\vec{OM})$.`,
            example: {
              question: 'احسب مرافق وطويلة العدد $z = 3 - 4i$.',
              given: '$z = 3 - 4i$.',
              required: '$\\bar{z}$ و $|z|$.',
              steps: ['نغير إشارة الجزء التخيلي: $\\bar{z} = 3 + 4i$.', 'الطويلة: $|z| = \\sqrt{3^2 + (-4)^2} = \\sqrt{9 + 16} = 5$.'],
              answer: '$\\bar{z} = 3 + 4i$ و $|z| = 5$.',
              why: 'الطويلة تمثل طول المتجه $\\vec{OM}$ حسب نظرية فيثاغورس.'
            },
            commonMistake: 'كتابة $|z| = \\sqrt{a^2 + (ib)^2}$؛ الصحيح هو $\\sqrt{a^2 + b^2}$ بدون $i$.',
            quiz: {
              question: 'أيّ مما يلي يمثل الجزء الحقيقي $\\operatorname{Re}(z)$؟',
              options: ['$\\frac{z - \\bar{z}}{2}$', '$\\frac{z + \\bar{z}}{2}$', '$z \\bar{z}$', '$\\frac{z}{\\bar{z}}$'],
              correct: 1,
              explanation: 'لأن $(x+iy) + (x-iy) = 2x$، وبالتالي $\\operatorname{Re}(z) = \\frac{z + \\bar{z}}{2}$.'
            }
          },
          {
            id: 'ch2-s2',
            title: '2. Trigonometric & Exponential Forms, De Moivre',
            titleAr: 'الشكل المثلثي والأسي وصيغة موافر',
            titleFr: 'Formes trigonométrique, exponentielle et De Moivre',
            content: `لكل $z = a + ib \\neq 0$ بطويلة $r = |z|$ وعمدة $\\theta$:
$$z = r(\\cos \\theta + i \\sin \\theta) = r e^{i\\theta}$$
**صيغ أولر (Euler formulas):**
$$\\cos \\theta = \\frac{e^{i\\theta} + e^{-i\\theta}}{2}, \\qquad \\sin \\theta = \\frac{e^{i\\theta} - e^{-i\\theta}}{2i}$$
**صيغة موافر (De Moivre\'s formula):** لكل $n \\in \\mathbb{N}$:
$$(\\cos \\theta + i \\sin \\theta)^n = \\cos(n\\theta) + i \\sin(n\\theta)$$`,
            example: {
              question: 'اكتب $z = 1 + i\\sqrt{3}$ بالشكل الأسي.',
              given: '$a = 1, b = \\sqrt{3}$.',
              required: '$z = re^{i\\theta}$.',
              steps: [
                '$r = \\sqrt{1 + 3} = 2$.',
                '$\\cos \\theta = \\frac{1}{2}$ و $\\sin \\theta = \\frac{\\sqrt{3}}{2} \\implies \\theta = \\frac{\\pi}{3}$.'
              ],
              answer: '$z = 2e^{i\\frac{\\pi}{3}}$.',
              why: 'التمثيل الأسي يسهل ضرب الأعداد وقسمتها ورفعها للقوى.'
            },
            commonMistake: 'اعتبار $z = -2e^{i\\theta}$ شكلاً أسياً صحيحاً! الطويلة يجب أن تكون موجبة دائماً: $z = 2e^{i(\\theta + \\pi)}$.',
            quiz: {
              question: 'ما قيمة $e^{i\\pi}$؟',
              options: ['$1$', '$-1$', '$i$', '$-i$'],
              correct: 1,
              explanation: '$e^{i\\pi} = \\cos \\pi + i \\sin \\pi = -1 + 0i = -1$.'
            }
          },
          {
            id: 'ch2-s3',
            title: '3. N-th Roots & Quadratic Equations in ℂ',
            titleAr: 'الجذور النونية ومعادلات الدرجة الثانية في ℂ',
            titleFr: 'Racines n-ièmes et équations du second degré',
            content: `لحل $z^n = \\omega = \\rho e^{i\\alpha}$ في $\\mathbb{C}$، توجد $n$ حلول متمايزة:
$$z_k = \\sqrt[n]{\\rho} \\, e^{i \\left( \\frac{\\alpha + 2k\\pi}{n} \\right)}, \\qquad k = 0, 1, \\ldots, n - 1$$
**معادلة الدرجة الثانية $az^2 + bz + c = 0$:**
- إذا كان $\\Delta = b^2 - 4ac < 0$ (ومعاملات حقيقية): $z_{1,2} = \\frac{-b \\pm i\\sqrt{-\\Delta}}{2a}$.
- إذا كانت المعاملات مركبة: نحسب الجذرين التربيعيين للعدد المركب $\\Delta$ بالطريقة الجبرية.`,
            example: {
              question: 'أوجد الجذرين التربيعيين للعدد المركب $\\omega = 3 + 4i$.',
              given: '$z = a + ib$ بحيث $z^2 = 3 + 4i$.',
              required: '$(a, b) \\in \\mathbb{R}^2$.',
              steps: [
                '$a^2 - b^2 = 3$ و $2ab = 4$ و $a^2 + b^2 = |\\omega| = 5$.',
                'بجمع الأولى والثالثة: $2a^2 = 8 \\implies a^2 = 4 \\implies a = \\pm 2$.',
                'من $2ab = 4$: إذا كان $a=2$ فإن $b=1$، وإذا كان $a=-2$ فإن $b=-1$.'
              ],
              answer: '$z_1 = 2 + i$ و $z_2 = -2 - i$.',
              why: 'استعمال معادلة الطويلة $a^2 + b^2 = |\\omega|$ يختصر حل جملة المعادلات.'
            },
            commonMistake: 'نسيان مطابقة إشارة $ab$ مع إشارة الجزء التخيلي $\\operatorname{Im}(\\omega)$.',
            quiz: {
              question: 'كم عدد الجذور التكعيبية للعدد $\\omega = 1$ في $\\mathbb{C}$؟',
              options: ['جذر واحد', 'جذران', '3 جذور', 'لا يوجد'],
              correct: 2,
              explanation: 'كل عدد مركب غير معدوم يقبل بالضبط $n$ جذوراً من الرتبة $n$ في $\\mathbb{C}$.'
            }
          }
        ],
        theorems: [
          {
            name: 'De Moivre & Geometry Transformations',
            hypotheses: '$z, z\', \\omega \\in \\mathbb{C}$ و $\\alpha, k \\in \\mathbb{R}$.',
            conclusion: 'الانسحاب: $z\' = z + a$ | الدوران: $z\' = \\omega + e^{i\\alpha}(z - \\omega)$ | التحاكي: $z\' = \\omega + k(z - \\omega)$.',
            arabicMeaning: 'التحويلات الهندسية في المستوي تُختصر في عمليات جبرية بسيطة على الأعداد المركبة.',
            proofSteps: ['من تعريف الدوران: $|z\'-\\omega| = |z-\\omega|$ والزاوية $\\arg(\\frac{z\'-\\omega}{z-\\omega}) = \\alpha$.', 'إذن $\\frac{z\'-\\omega}{z-\\omega} = e^{i\\alpha} \\implies z\' = \\omega + e^{i\\alpha}(z-\\omega)$.'],
            application: 'التمرين 10 من TD 2.'
          }
        ],
        exercises: [
          {
            id: 'td2-ex3',
            type: 'original',
            label: 'TD 2 — Exercise 3',
            statement: 'Linearize $\\cos^3 \\theta$ and $\\sin^3 \\theta$.',
            objective: 'استخدام صيغ أولر لتحويل القوى المثلثية إلى مجموع.',
            concepts: ['صيغ أولر', 'متطابقة التكعيب'],
            steps: [
              '$\\cos^3 \\theta = \\left(\\frac{e^{i\\theta} + e^{-i\\theta}}{2}\\right)^3 = \\frac{1}{8}(e^{3i\\theta} + 3e^{i\\theta} + 3e^{-i\\theta} + e^{-3i\\theta})$.',
              'نجمع الأزواج المترافقة: $\\frac{1}{4}\\cos(3\\theta) + \\frac{3}{4}\\cos \\theta$.'
            ],
            finalAnswer: '$\\cos^3 \\theta = \\frac{1}{4}\\cos 3\\theta + \\frac{3}{4}\\cos \\theta$، و $\\sin^3 \\theta = \\frac{3}{4}\\sin \\theta - \\frac{1}{4}\\sin 3\\theta$.'
          },
          {
            id: 'td2-ex5',
            type: 'original',
            label: 'TD 2 — Exercise 5',
            statement: 'Let $\\omega = 5 + 12i$. Verify $|\\omega| = 13$ and find its square roots.',
            objective: 'حساب الجذور التربيعية لعدد مركب بالطريقة الجبرية.',
            concepts: ['الطويلة', 'الجذور التربيعية'],
            steps: [
              '$|\\omega| = \\sqrt{5^2 + 12^2} = \\sqrt{25 + 144} = \\sqrt{169} = 13$.',
              '$a^2 - b^2 = 5$ و $a^2 + b^2 = 13 \\implies 2a^2 = 18 \\implies a = \\pm 3$.',
              'من $2ab = 12 \\implies ab = 6 > 0 \\implies b = \\pm 2$.'
            ],
            finalAnswer: '$z_1 = 3 + 2i$ و $z_2 = -3 - 2i$.'
          }
        ],
        summary: {
          definitions: ['$z = x + iy$', '$\\bar{z}$', '$|z|$', '$\\arg(z)$', '$e^{i\\theta}$'],
          theorems: ['صيغة موافر، صيغ أولر، الجذور النونية في $\\mathbb{C}$'],
          formulas: ['$|z|^2 = z\\bar{z}$', '$e^{i\\theta} = \\cos\\theta + i\\sin\\theta$'],
          mistakes: ['إدخال $i$ داخل الجذر عند حساب الطويلة', 'استعمال طويلة سالبة في الشكل الأسي']
        }
      }
    ]
  }
];

// ============================================================================
// 4. ANALYS 1 AUTH SCREEN (STUDENT + ADMIN FOR abodcheb@gmail.com)
// ============================================================================

const Analys1AuthScreen = ({ onAuthenticated, darkMode, setDarkMode }) => {
  const [displayName, setDisplayName] = useState('');
  const [accountType, setAccountType] = useState('student'); // 'student' | 'admin'
  const [signUpEmail, setSignUpEmail] = useState('');
  const [reEmail, setReEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [showSignUpPass, setShowSignUpPass] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  const [adminCreds, setAdminCreds] = useState(null);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [sendingAdmin, setSendingAdmin] = useState(false);

  const handleGenerateAndSendAdmin = async () => {
    setErrorMsg('');
    setNotice('');
    setSendingAdmin(true);

    const generatedPass = generateStrongPassword(14);
    setAdminCreds({ email: ADMIN_EMAIL, password: generatedPass });
    setAccountType('admin');
    setSignUpEmail(ADMIN_EMAIL);
    setReEmail(ADMIN_EMAIL);
    setSignUpPassword(generatedPass);
    setLoginEmail(ADMIN_EMAIL);

    try {
      const res = await fetch(ADMIN_SEND_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: ADMIN_EMAIL,
          role: 'admin',
          password: generatedPass,
          createdAt: new Date().toISOString(),
        }),
      });

      if (res.ok) {
        setNotice(`تم إنشاء حساب الأدمن وإرساله إلى ${ADMIN_EMAIL}.`);
      } else {
        setNotice(
          `تم إنشاء حساب الأدمن لـ ${ADMIN_EMAIL}. أضف مسار ${ADMIN_SEND_ENDPOINT} على Vercel لإرسال الإيميل تلقائياً.`
        );
      }
    } catch {
      setNotice(
        `تم إنشاء حساب الأدمن لـ ${ADMIN_EMAIL}. أضف مسار ${ADMIN_SEND_ENDPOINT} على Vercel لإرسال الإيميل تلقائياً.`
      );
    } finally {
      setSendingAdmin(false);
    }
  };

  const handleSignUp = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setNotice('');

    const cleanEmail = signUpEmail.trim().toLowerCase();
    if (!cleanEmail || cleanEmail !== reEmail.trim().toLowerCase()) {
      setErrorMsg('تأكد من تطابق البريد الإلكتروني في حقلي Email و Re-enter email.');
      return;
    }
    if (signUpPassword.length < 6) {
      setErrorMsg('يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.');
      return;
    }

    if (accountType === 'admin') {
      if (cleanEmail !== ADMIN_EMAIL) {
        setErrorMsg(`حساب الأدمن مقتصر على ${ADMIN_EMAIL} فقط.`);
        return;
      }
      setAdminCreds({ email: ADMIN_EMAIL, password: signUpPassword });
      onAuthenticated({
        role: 'admin',
        email: ADMIN_EMAIL,
        name: displayName.trim() || 'Admin',
      });
      return;
    }

    onAuthenticated({
      role: 'student',
      email: cleanEmail,
      name: displayName.trim() || 'Student',
    });
  };

  const handleSignIn = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanEmail = loginEmail.trim().toLowerCase();

    if (!cleanEmail || !loginPassword) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }

    if (cleanEmail === ADMIN_EMAIL) {
      if (!adminCreds || loginPassword !== adminCreds.password) {
        setErrorMsg('كلمة مرور الأدمن غير صحيحة أو لم يتم إنشاء الحساب بعد.');
        return;
      }
      onAuthenticated({
        role: 'admin',
        email: ADMIN_EMAIL,
        name: displayName.trim() || 'Admin',
      });
      return;
    }

    onAuthenticated({
      role: 'student',
      email: cleanEmail,
      name: displayName.trim() || cleanEmail.split('@')[0],
    });
  };

  const surface = darkMode ? 'bg-[#070b14] text-slate-100' : 'bg-slate-100 text-slate-900';
  const navBg = darkMode ? 'bg-[#090e1a] border-slate-800/80' : 'bg-white border-slate-200';
  const cardBg = darkMode ? 'bg-[#0d1424] border-slate-800/90' : 'bg-white border-slate-200';
  const inputBg = darkMode
    ? 'bg-[#090e1a] border-slate-800 text-white placeholder-slate-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400';

  return (
    <div dir="ltr" className={`min-h-screen flex flex-col justify-between ${surface}`}>
      <header className={`border-b px-4 sm:px-8 py-3 flex items-center justify-between gap-4 ${navBg}`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-extrabold text-sm">
            A1
          </div>
          <div className="leading-tight">
            <div className="text-xs font-extrabold tracking-wide">Analys 1</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">LEARNING HUB</div>
          </div>
        </div>

        <nav className="hidden xl:flex items-center gap-5 text-xs text-slate-400 font-medium">
          <span>Home</span>
          <span>Chapters</span>
          <span>TP &amp; TD</span>
          <span>Glossary</span>
          <span>Arena</span>
          <span>Focus</span>
          <span>Plan</span>
          <span>Student progress</span>
          <span className="text-white border-b-2 border-blue-500 pb-1 font-semibold">Account</span>
          <span>About</span>
        </nav>

        <button
          type="button"
          onClick={() => setDarkMode((d) => !d)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
            darkMode
              ? 'bg-[#11192d] border-slate-700 text-slate-200 hover:bg-slate-800'
              : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
          }`}
        >
          {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
        </button>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-blue-500">
            STUDENT &amp; ADMIN ACCOUNT
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Join the Analys 1 learning hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Create an account to access chapters and exercises, or sign in with your account. Admin access is restricted to{' '}
            <span className="font-mono text-amber-400">{ADMIN_EMAIL}</span>.
          </p>
        </div>

        <div className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardBg}`}>
          <div className="text-xs text-slate-300 space-y-0.5">
            <div className="font-bold flex items-center gap-1.5 text-amber-400">
              <KeyRound className="w-4 h-4" />
              <span>Admin Account Provisioning ({ADMIN_EMAIL})</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Generate admin credentials and send them to {ADMIN_EMAIL}.
            </p>
          </div>
          <button
            type="button"
            disabled={sendingAdmin}
            onClick={handleGenerateAndSendAdmin}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition disabled:opacity-50 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sendingAdmin ? 'Sending...' : 'Create & Send Admin Account'}</span>
          </button>
        </div>

        {notice && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-400 font-medium">
            {notice}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400 font-semibold">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form onSubmit={handleSignUp} className={`rounded-2xl border p-6 space-y-4 ${cardBg}`}>
            <h2 className="text-base font-bold">Create account</h2>

            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-[11px] text-slate-300 leading-relaxed">
              Make sure this is the correct email you can access, then enter it again below. Admin accounts are restricted to{' '}
              <span className="font-mono text-amber-400">{ADMIN_EMAIL}</span>.
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Display name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className={`w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-blue-500 ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Account type</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAccountType('student')}
                  className={`text-left rounded-xl border p-3 transition ${
                    accountType === 'student'
                      ? 'border-blue-500 bg-blue-600/10'
                      : 'border-slate-800 bg-[#090e1a]/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <GraduationCap className="w-4 h-4 text-blue-400" />
                    <span>Student</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">Regular student access</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAccountType('admin');
                    if (!signUpEmail) setSignUpEmail(ADMIN_EMAIL);
                    if (!reEmail) setReEmail(ADMIN_EMAIL);
                  }}
                  className={`text-left rounded-xl border p-3 transition ${
                    accountType === 'admin'
                      ? 'border-amber-500 bg-amber-600/10'
                      : 'border-slate-800 bg-[#090e1a]/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    <span>Admin</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">Only {ADMIN_EMAIL}</p>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={signUpEmail}
                onChange={(e) => setSignUpEmail(e.target.value)}
                placeholder={accountType === 'admin' ? ADMIN_EMAIL : 'student@university.edu'}
                className={`w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-blue-500 ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Re-enter email</label>
              <input
                type="email"
                required
                value={reEmail}
                onChange={(e) => setReEmail(e.target.value)}
                placeholder="Re-enter email"
                className={`w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-blue-500 ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showSignUpPass ? 'text' : 'password'}
                  required
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder="Enter password"
                  className={`w-full rounded-lg border px-3 py-2 pr-12 text-xs outline-none focus:border-blue-500 ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={() => setShowSignUpPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 hover:text-white"
                >
                  {showSignUpPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
            >
              Sign up
            </button>
          </form>

          <form onSubmit={handleSignIn} className={`rounded-2xl border p-6 space-y-4 ${cardBg}`}>
            <h2 className="text-base font-bold">Sign in</h2>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Enter your email"
                className={`w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-blue-500 ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showLoginPass ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full rounded-lg border px-3 py-2 pr-12 text-xs outline-none focus:border-blue-500 ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 hover:text-white"
                >
                  {showLoginPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
            >
              Sign in
            </button>

            <div className="pt-2 space-y-2 text-[11px] text-slate-400 leading-relaxed">
              <p className="text-blue-400 hover:underline cursor-pointer">Forgot your password?</p>
              <p>
                Student accounts access learning materials directly, while admin access is reserved strictly for{' '}
                <span className="font-mono text-amber-400">{ADMIN_EMAIL}</span>.
              </p>
            </div>
          </form>
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          Analys 1 Learning Hub — Emails are used for account identification and admin credential provisioning to {ADMIN_EMAIL}.
        </p>
      </main>

      <footer className={`border-t px-4 sm:px-8 py-3 flex items-center justify-between text-[11px] text-slate-400 ${navBg}`}>
        <div className="flex items-center gap-2 font-bold text-slate-300">
          <span className="w-5 h-5 rounded bg-blue-600 text-white inline-flex items-center justify-center text-[10px]">
            A1
          </span>
          <span>Analys 1</span>
        </div>
        <div>University Study Hub</div>
      </footer>
    </div>
  );
};

// ============================================================================
// 5. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [session, setSession] = useState(null);
  const [modules] = useState(INITIAL_MODULES);
  const [selectedChapterId, setSelectedChapterId] = useState('ch1');
  const [activeTab, setActiveTab] = useState('intro');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'bot',
      text: 'مرحباً بك في Analys 1! اسألني عن أي مبرهنة، تعريف، أو تمرين TD.',
    },
  ]);
  const [loadingChat, setLoadingChat] = useState(false);

  const activeChapter = useMemo(() => {
    for (const mod of modules) {
      const found = mod.chapters.find((c) => c.id === selectedChapterId);
      if (found) return found;
    }
    return modules[0].chapters[0];
  }, [modules, selectedChapterId]);

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || loadingChat) return;
    const question = chatInput.trim();
    setChatInput('');
    setChatMessages((prev) => [...prev, { sender: 'user', text: question }]);
    setLoadingChat(true);

    const reply = await callGeminiAPI({
      prompt: question,
      systemInstruction: `أنت أستاذ جامعي مساعد في مقرر Analys 1. الفصل الحالي هو: ${activeChapter.titleAr} (${activeChapter.title}). اشرح بوضوح ودقة مع استخدام رموز LaTeX عند الحاجة.`,
    });

    setChatMessages((prev) => [...prev, { sender: 'bot', text: reply }]);
    setLoadingChat(false);
  };

  if (!session) {
    return (
      <Analys1AuthScreen
        onAuthenticated={setSession}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />
    );
  }

  return (
    <div
      dir="rtl"
      className={`min-h-screen transition-colors ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
      style={{ fontFamily: "'Cairo', 'Inter', sans-serif" }}
    >
      <header
        className={`sticky top-0 z-30 border-b px-4 py-3 flex items-center justify-between gap-3 ${
          darkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold">
            <Sigma className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold">Analys 1</h1>
            <p className="text-[11px] text-slate-400">
              {session.role === 'admin'
                ? `وضع الأدمن (${session.email})`
                : `وضع الطالب — ${session.name}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className={`p-2 rounded-xl border transition ${
              darkMode ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-100'
            }`}
            title="تبديل الوضع الليلي/النهاري"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          <button
            type="button"
            onClick={() => setSession(null)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600/15 text-rose-500 hover:bg-rose-600/25 text-xs font-bold transition"
          >
            <LogOut className="w-4 h-4" />
            خروج
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <aside className="lg:col-span-3 space-y-2">
          <div
            className={`rounded-2xl border p-3 space-y-1.5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <p className="text-xs font-bold text-indigo-500 px-2 py-1">فصول Analys 1</p>
            {modules[0].chapters.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  setSelectedChapterId(ch.id);
                  setActiveTab('intro');
                }}
                className={`w-full text-right px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                  selectedChapterId === ch.id
                    ? 'bg-indigo-600 text-white'
                    : darkMode
                    ? 'hover:bg-slate-800 text-slate-300'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                {ch.number}. {ch.titleAr}
              </button>
            ))}
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-4">
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 border-slate-800/40">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold">
                  الفصل {activeChapter.number}: {activeChapter.titleAr}
                </h2>
                <p className="text-xs text-slate-400" dir="ltr">
                  {activeChapter.title}
                </p>
              </div>
              {session.role === 'admin' && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 text-xs font-bold">
                  صلاحيات الأدمن مفعّلة
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { id: 'intro', label: 'مقدمة الفصل' },
                { id: 'lessons', label: 'الدروس والأمثلة' },
                { id: 'theorems', label: 'المبرهنات' },
                { id: 'exercises', label: 'تمارين TD' },
                { id: 'summary', label: 'ملخص الفصل' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    activeTab === tab.id
                      ? 'bg-indigo-600 text-white'
                      : darkMode
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'intro' && (
              <div className="space-y-4">
                <div
                  className={`rounded-xl border p-4 space-y-2 ${
                    darkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <h3 className="font-bold text-indigo-500">نظرة عامة</h3>
                  <p className="text-sm">
                    <MathText text={activeChapter.intro.overview} />
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-4 space-y-2 ${
                    darkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <h3 className="font-bold text-indigo-500">لماذا ندرس هذا الفصل؟</h3>
                  <p className="text-sm">
                    <MathText text={activeChapter.intro.whyStudy} />
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'lessons' && (
              <div className="space-y-4">
                {activeChapter.sections.map((sec) => (
                  <div
                    key={sec.id}
                    className={`rounded-xl border p-4 space-y-3 ${
                      darkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <h3 className="font-bold text-base text-indigo-500">{sec.titleAr}</h3>
                    <div className="text-sm whitespace-pre-line">
                      <MathText text={sec.content} />
                    </div>
                    {sec.example && (
                      <div className="rounded-lg bg-indigo-500/10 border border-indigo-500/20 p-3 space-y-1.5 text-xs sm:text-sm">
                        <p className="font-bold">مثال: <MathText text={sec.example.question} /></p>
                        {sec.example.steps.map((st, i) => (
                          <p key={i}>• <MathText text={st} /></p>
                        ))}
                        <p className="font-bold text-emerald-500">النتيجة: <MathText text={sec.example.answer} /></p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'theorems' && (
              <div className="space-y-3">
                {activeChapter.theorems.map((th, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border p-4 space-y-2 ${
                      darkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <h3 className="font-bold text-indigo-500">{th.name}</h3>
                    <p className="text-sm"><MathText text={th.arabicMeaning} /></p>
                    <p className="text-xs text-slate-400">الفرضيات: <MathText text={th.hypotheses} /></p>
                    <p className="text-xs text-emerald-500">النتيجة: <MathText text={th.conclusion} /></p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'exercises' && (
              <div className="space-y-3">
                {activeChapter.exercises.map((ex) => (
                  <div
                    key={ex.id}
                    className={`rounded-xl border p-4 space-y-2 ${
                      darkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500 text-xs font-bold">
                      {ex.label}
                    </span>
                    <p className="text-sm font-semibold" dir="ltr">
                      <MathText text={ex.statement} />
                    </p>
                    {ex.steps.map((st, idx) => (
                      <p key={idx} className="text-xs sm:text-sm">
                        {idx + 1}. <MathText text={st} />
                      </p>
                    ))}
                    <p className="text-xs sm:text-sm font-bold text-emerald-500">
                      الحل النهائي: <MathText text={ex.finalAnswer} />
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'summary' && activeChapter.summary && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-slate-800 p-3.5 space-y-1.5">
                  <h4 className="font-bold text-indigo-500">التعريفات</h4>
                  {activeChapter.summary.definitions.map((d, i) => (
                    <p key={i}><MathText text={d} /></p>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-800 p-3.5 space-y-1.5">
                  <h4 className="font-bold text-emerald-500">القوانين والمبرهنات</h4>
                  {activeChapter.summary.formulas.map((f, i) => (
                    <p key={i}><MathText text={f} /></p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <div className="fixed bottom-4 left-4 z-40">
        {chatOpen ? (
          <div
            className={`w-80 sm:w-96 rounded-2xl border shadow-2xl overflow-hidden ${
              darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
            }`}
          >
            <div className="bg-indigo-600 text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
              <span>الأستاذ الذكي</span>
              <button type="button" onClick={() => setChatOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto p-3 space-y-2 text-xs">
              {chatMessages.map((m, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-xl ${
                    m.sender === 'user'
                      ? 'bg-indigo-600 text-white mr-6'
                      : darkMode
                      ? 'bg-slate-800 text-slate-200 ml-6'
                      : 'bg-slate-100 text-slate-800 ml-6'
                  }`}
                >
                  <MathText text={m.text} />
                </div>
              ))}
              {loadingChat && <p className="text-slate-400">جاري التفكير...</p>}
            </div>
            <form onSubmit={handleSendChat} className="p-2 border-t border-slate-800 flex gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="اسأل عن مبرهنة، تعريف، أو تمرين TD..."
                className={`flex-1 px-3 py-1.5 rounded-xl border text-xs outline-none ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <button
                type="submit"
                className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white"
                title="إرسال"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl flex items-center gap-2 text-xs font-bold"
          >
            <MessageSquare className="w-4 h-4" />
            اسأل الأستاذ الذكي
          </button>
        )}
      </div>
    </div>
  );
}
