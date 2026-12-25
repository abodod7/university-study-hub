import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  BookOpen, GraduationCap, Calculator, Upload, Users, BarChart3,
  FileText, CheckCircle2, Circle, Lock, Unlock, LogOut, LogIn,
  Sun, Moon, Search, Menu, X, ChevronRight, ChevronDown, Clock,
  Award, Sparkles, Send, Bot, User, Shield, Trash2, Edit3, Plus,
  AlertCircle, Check, HelpCircle, ArrowLeft, ArrowRight, RefreshCw,
  Eye, EyeOff, Layers, Compass, Sigma, FunctionSquare, TrendingUp,
  Download, Settings, KeyRound, Play, Pause, RotateCcw, Award as Trophy,
  Bookmark, ExternalLink, FileUp, FolderOpen, MessageSquare, Brain
} from 'lucide-react';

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

    // Load Cairo font for Arabic & Inter for Latin
    if (!document.getElementById('hub-fonts')) {
      const link = document.createElement('link');
      link.id = 'hub-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);
    }

    // Load KaTeX CSS
    if (!document.getElementById('katex-css')) {
      const css = document.createElement('link');
      css.id = 'katex-css';
      css.rel = 'stylesheet';
      css.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';
      document.head.appendChild(css);
    }

    // Load KaTeX JS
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

// Renders text containing inline $...$ and block $$...$$ LaTeX safely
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
  const apiKey = ''; // Automatically injected by environment at runtime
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
    } catch (err) {
      if (attempt === 3) {
        return `⚠️ عذراً، تعذّر الاتصال بالخادم الذكي حالياً (تأكد من الاتصال أو مفتاح API). إليك تلميح سريع بناءً على محتوى المقرر: راجع التعريفات الأساسية والنظريات المرتبطة بسؤالك في قسم الشرح التفصيلي والأمثلة المحلولة.`;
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
    title: 'Analysis 1',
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
- **القيمة العظمى / الصغرى ($\max / \\min$):** إذا انتمى $\\sup A$ إلى $A$ يُسمى $\\max A$.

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
**صيغة موافر (De Moivre's formula):** لكل $n \\in \\mathbb{N}$:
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
          definitions: ['$z = x + iy$, $\\bar{z}$, $|z|$, $\\arg(z)$, $e^{i\\theta}$.'],
          theorems: ['صيغ أولر، صيغة موافر، الجذور النونية، التحويلات الهندسية.'],
          formulas: ['$z_1 z_2 = r_1 r_2 e^{i(\\theta_1+\\theta_2)}$', '$\\arg\\left(\\frac{z_C-z_A}{z_B-z_A}\\right) = (\\vec{AB}, \\vec{AC})$'],
          mistakes: ['ترك إشارة سالبة أمام الشكل الأسي $-re^{i\\theta}$ بدلاً من $re^{i(\\theta+\\pi)}$.']
        }
      },
      {
        id: 'ch3',
        number: 3,
        title: 'Real Numerical Sequences',
        titleAr: 'المتتاليات العددية الحقيقية',
        titleFr: 'Les suites numériques réelles',
        sourcePdf: 'Chapter 3.pdf',
        tdPdf: 'TD 3.pdf',
        intro: {
          overview: 'يدرس هذا الفصل المتتاليات العددية $(u_n)_{n\\in\\mathbb{N}}$، رتابتها، محدوديتها، نهايتها بالتعريف الدقيق $\\varepsilon - N$، المتتاليات الجزئية، المتتاليات المتجاورة، المتتاليات التراجعية، ومتتاليات كوشي.',
          whyStudy: 'المتتاليات هي المدخل المباشر لمفهوم التقارب والتقريب العددي (Numerical Approximation) في الحاسوب والذكاء الاصطناعي.',
          importance: 'تُستخدم مبرهنات هذا الفصل لإثبات وجود النهاية حتى دون معرفة قيمتها (مبرهنة التقارب الرتيب وبولزانو-فايرشتراس).',
          prerequisites: ['الفصل الأول: $\\sup, \\inf$ وخاصية أرخميدس'],
          objectives: [
            'كتابة وإثبات النهاية باستخدام تعريف $\\varepsilon - N$.',
            'تطبيق مبرهنة الحصر (Gendarmes) والمتتاليات المتجاورة.',
            'دراسة المتتاليات التراجعية $u_{n+1} = f(u_n)$.',
            'استخدام معيار كوشي لإثبات التقارب أو التباعد.'
          ]
        },
        sections: [
          {
            id: 'ch3-s1',
            title: '1. Limit Definition (ε-N) & Squeeze Theorem',
            titleAr: 'تعريف النهاية (ε-N) ومبرهنة الحصر',
            titleFr: 'Définition de la limite et théorème des gendarmes',
            content: `نقول إن المتتالية $(u_n)$ تتقارب نحو $l \\in \\mathbb{R}$ إذا وفقط إذا:
$$\\forall \\varepsilon > 0,\\; \\exists N \\in \\mathbb{N},\\; \\forall n \\ge N \\implies |u_n - l| < \\varepsilon$$
**مبرهنة الحصر (Gendarmes' Theorem):** إذا كان $u_n \\le w_n \\le v_n$ بدءاً من رتبة معينة، وكان $\\lim u_n = \\lim v_n = l$، فإن $\\lim w_n = l$.`,
            example: {
              question: 'أثبت بالتعريف أن $\\lim_{n\\to+\\infty} \\frac{1}{n} = 0$.',
              given: '$u_n = \\frac{1}{n}$, $l = 0$.',
              required: 'إيجاد $N \\in \\mathbb{N}$ بدلالة $\\varepsilon > 0$.',
              steps: ['نريد $\\left|\\frac{1}{n} - 0\\right| = \\frac{1}{n} < \\varepsilon \\iff n > \\frac{1}{\\varepsilon}$.', 'حسب خاصية أرخميدس نختار $N = E\\left(\\frac{1}{\\varepsilon}\\right) + 1$.'],
              answer: 'بذلك يثبت $\\lim_{n\\to+\\infty} \\frac{1}{n} = 0$.',
              why: 'كلما صغرت $\\varepsilon$ نجد رتبة $N$ تصبح بعدها جميع الحدود أقرب إلى الصفر من $\\varepsilon$.'
            },
            commonMistake: 'اختيار $N$ يعتمد على $n$؛ يجب أن يعتمد $N$ فقط على $\\varepsilon$!',
            quiz: {
              question: 'كل متتالية متقاربة هي:',
              options: ['متزايدة', 'محدودة', 'موجبة', 'هندسية'],
              correct: 1,
              explanation: 'مبرهنة أساسية: كل متتالية متقاربة في $\\mathbb{R}$ تكون محدودة (والعكس غير صحيح مثل $(-1)^n$).'
            }
          },
          {
            id: 'ch3-s2',
            title: '2. Subsequences, Adjacent & Cauchy Sequences',
            titleAr: 'المتتاليات الجزئية والمتجاورة وكوشي',
            titleFr: 'Suites extraites, adjacentes et de Cauchy',
            content: `**المتتاليتان المتجاورتان (Adjacent sequences):** $(u_n)$ متزايدة، $(v_n)$ متناقصة، و $\\lim_{n\\to\\infty}(v_n - u_n) = 0$. النتيجة: تتقاربان نحو **نفس النهاية** $l$.

**مبرهنة بولزانو-فايرشتراس (Bolzano-Weierstrass):** من كل متتالية حقيقية محدودة يمكن استخراج متتالية جزئية متقاربة.

**متتالية كوشي (Cauchy sequence):**
$$\\forall \\varepsilon > 0,\\; \\exists N \\in \\mathbb{N},\\; \\forall p, q \\ge N \\implies |u_p - u_q| < \\varepsilon$$
في $\\mathbb{R}$: المتتالية متقاربة **إذا وفقط إذا** كانت متتالية كوشي.`,
            example: {
              question: 'بيّن أن المتتالية $u_n = (-1)^n$ متباعدة.',
              given: '$u_n = (-1)^n$.',
              required: 'إثبات عدم وجود نهاية في $\\mathbb{R}$.',
              steps: ['المتتالية الجزئية الزوجية $u_{2n} = 1 \\to 1$.', 'المتتالية الجزئية الفردية $u_{2n+1} = -1 \\to -1$.', 'بما أن $1 \\neq -1$، فالمتتالية متباعدة.'],
              answer: '$(u_n)$ متباعدة.',
              why: 'إذا تقاربت متتالية فإن جميع متتالياتها الجزئية تتقارب نحو نفس النهاية.'
            },
            commonMistake: 'الظن أن $u_{n+1} - u_n \\to 0$ يكفي لإثبات أن المتتالية كوشي (مثال مضاد: المتسلسلة التوافقية $\\sum \\frac{1}{n}$).',
            quiz: {
              question: 'إذا كانت $(u_n)$ متتالية كوشي في $\\mathbb{R}$، فإنها:',
              options: ['متباعدة', 'محدودة ومتقاربة', 'رتيبة حتماً', 'تؤول إلى $+\\infty$'],
              correct: 1,
              explanation: 'الحقل $\\mathbb{R}$ كامل (Complete)، لذلك كل متتالية كوشي فيه محدودة ومتقاربة.'
            }
          }
        ],
        theorems: [
          {
            name: 'Theorem 4.1: Adjacent Sequences Theorem',
            hypotheses: '$(u_n)$ متزايدة، $(v_n)$ متناقصة، $\\lim(u_n - v_n) = 0$.',
            conclusion: 'تتقارب $(u_n)$ و $(v_n)$ نحو نفس النهاية $l$.',
            arabicMeaning: 'إذا اقتربت متتالية صاعدة من متتالية هابطة حتى تلاشى الفرق بينهما، فلا بد أن تلتقيا في نقطة واحدة.',
            proofSteps: ['$u_0 \\le u_n \\le v_n \\le v_0$.', '$(u_n)$ متزايدة ومحدودة من الأعلى بـ $v_0 \\implies u_n \\to l$.', '$(v_n)$ متناقصة ومحدودة من الأسفل بـ $u_0 \\implies v_n \\to l\'$.', '$l\' - l = \\lim(v_n - u_n) = 0 \\implies l = l\'$.'],
            application: 'التمرين 7 و 8 من TD 3.'
          }
        ],
        exercises: [
          {
            id: 'td3-ex4',
            type: 'original',
            label: 'TD 3 — Exercise 4',
            statement: 'For $n \\ge 2$, let $u_n = \\left(1 - \\frac{1}{2^2}\\right)\\left(1 - \\frac{1}{3^2}\\right)\\cdots\\left(1 - \\frac{1}{n^2}\\right)$. Calculate $u_n$ and find $\\lim u_n$.',
            objective: 'استعمال الجداء التلسكوبي (Telescoping product).',
            concepts: ['المتطابقة الشهيرة $k^2 - 1 = (k-1)(k+1)$'],
            steps: [
              '$1 - \\frac{1}{k^2} = \\frac{(k-1)(k+1)}{k \\cdot k}$.',
              'بالجداء تُختزل الحدود الوسطية: $u_n = \\frac{1}{2} \\cdot \\frac{n+1}{n}$.',
              'بأخذ النهاية: $\\lim_{n\\to+\\infty} u_n = \\frac{1}{2}$.'
            ],
            finalAnswer: '$u_n = \\frac{n+1}{2n}$ و $\\lim u_n = \\frac{1}{2}$.'
          }
        ],
        summary: {
          definitions: ['المتتالية الحسابية والهندسية، الرتابة، المحدودية، المتتالية الجزئية، قيم الالتصاق، كوشي.'],
          theorems: ['مبرهنة الحصر، بولزانو-فايرشتراس، المتتاليات المتجاورة، اكتمال $\\mathbb{R}$.'],
          formulas: ['$|u_n - l| < \\varepsilon$', '$u_{n+1} = f(u_n) \\implies f(l) = l$'],
          mistakes: ['تطبيق $l = f(l)$ دون التحقق من استمرارية $f$ وتقارب $(u_n)$ أولاً!']
        }
      },
      {
        id: 'ch4',
        number: 4,
        title: 'Real Functions of a Real Variable',
        titleAr: 'الدوال الحقيقية لمتغير حقيقي',
        titleFr: 'Fonctions réelles d\'une variable réelle',
        sourcePdf: 'Chapter 4.pdf',
        tdPdf: 'TD 4.pdf',
        intro: {
          overview: 'ينتقل هذا الفصل من المتتاليات إلى الدوال الحقيقية: النهايات بتعريف $\\varepsilon - \\delta$، الاستمرارية، الاستمرارية المنتظمة وليبشيتز، المبرهنات الأساسية (IVT و Weierstrass)، ورموز لانداو ($O, o, \\sim$).',
          whyStudy: 'الدوال المستمرة والرموز المقاربة هي اللغة اليومية لتحليل الخوارزميات ($O(n^2)$) ودراسة الظواهر الفيزيائية.',
          importance: 'يجمع بين الدقة التحليلية وتقنيات حساب النهايات الصعبة بسرعة.',
          prerequisites: ['الفصول 1 و 3 (خاصة المتتاليات والنهايات)'],
          objectives: [
            'برهان النهايات بتعريف $\\varepsilon - \\delta$.',
            'إثبات عدم وجود نهاية أو استمرارية باستخدام المتتاليات.',
            'تطبيق مبرهنة القيم الوسطى (IVT) وهاين (Heine).',
            'استخدام المكافئات (Equivalents) ورموز لانداو.'
          ]
        },
        sections: [
          {
            id: 'ch4-s1',
            title: '1. Limits (ε-δ) & Continuity',
            titleAr: 'النهايات (ε-δ) والاستمرارية',
            titleFr: 'Limites et continuité',
            content: `نقول إن $\\lim_{x \\to x_0} f(x) = l$ إذا وفقط إذا:
$$\\forall \\varepsilon > 0,\\; \\exists \\delta > 0,\\; \\forall x \\in I,\\; |x - x_0| < \\delta \\implies |f(x) - l| < \\varepsilon$$
**الاستمرارية عند $x_0$:** $f$ مستمرة عند $x_0 \\iff \\lim_{x \\to x_0} f(x) = f(x_0)$.

**مبرهنة القيم الوسطى (IVT):** إذا كانت $f$ مستمرة على $[a, b]$ وكان $f(a)f(b) < 0$، فيوجد $c \\in ]a, b[$ بحيث $f(c) = 0$.`,
            example: {
              question: 'أثبت بالتعريف أن $\\lim_{x \\to 2} (3x + 1) = 7$.',
              given: '$f(x) = 3x + 1$, $x_0 = 2$, $l = 7$.',
              required: 'إيجاد $\\delta > 0$ بدلالة $\\varepsilon$.',
              steps: ['$|f(x) - 7| = |3x - 6| = 3|x - 2| < \\varepsilon \\iff |x - 2| < \\frac{\\varepsilon}{3}$.', 'نختار $\\delta = \\frac{\\varepsilon}{3}$.'],
              answer: 'تم الإثبات باختيار $\\delta = \\frac{\\varepsilon}{3}$.',
              why: 'تتحكم $\\delta$ في قرب $x$ من $2$ لضمان قرب $f(x)$ من $7$.'
            },
            commonMistake: 'تطبيق مبرهنة القيم الوسطى على دالة غير مستمرة! (راجع التمرين 13 من TD 4).',
            quiz: {
              question: 'أي من النهايات الشهيرة التالية تساوي $\\frac{1}{2}$؟',
              options: ['$\\lim_{x\\to 0}\\frac{\\sin x}{x}$', '$\\lim_{x\\to 0}\\frac{1 - \\cos x}{x^2}$', '$\\lim_{x\\to 0}\\frac{\\tan x}{x}$', '$\\lim_{x\\to 0^+}(1+x)^{1/x}$'],
              correct: 1,
              explanation: 'نعلم أن $1 - \\cos x \\sim_0 \\frac{x^2}{2}$، إذن النهاية تساوي $\\frac{1}{2}$.'
            }
          },
          {
            id: 'ch4-s2',
            title: '2. Landau Symbols (O, o, ~) & Equivalents',
            titleAr: 'رموز لانداو والدوال المكافئة',
            titleFr: 'Symboles de Landau et fonctions équivalentes',
            content: `عند $x_0$:
- $f =_{x_0} O(g)$: $\\frac{f}{g}$ محدودة بجوار $x_0$.
- $f =_{x_0} o(g)$: $\\lim_{x \\to x_0} \\frac{f(x)}{g(x)} = 0$.
- $f \\sim_{x_0} g$: $\\lim_{x \\to x_0} \\frac{f(x)}{g(x)} = 1$.

**قاعدة هامة:** يُسمح باستخدام المكافئات في **الجداء والقسمة**، ولا يُسمح بها عموماً في الجمع والطرح!`,
            example: {
              question: 'احسب $\\lim_{x \\to 0} \\frac{(1 - \\cos x) \\sin x}{x^2 \\ln(1+x)}$.',
              given: 'مكافئات بجوار $0$: $1-\\cos x \\sim \\frac{x^2}{2}$, $\\sin x \\sim x$, $\\ln(1+x) \\sim x$.',
              required: 'إيجاد النهاية.',
              steps: ['بما أن العملية جداء وقسمة نعوض بالمكافئات: $\\frac{(x^2/2) \\cdot x}{x^2 \\cdot x} = \\frac{1}{2}$.'],
              answer: '$\\frac{1}{2}$.',
              why: 'المكافئات تعزل الحد المسيطر عند الصفر.'
            },
            commonMistake: 'تعويض $\\sin x$ بـ $x$ في $\\frac{x - \\sin x}{x^3}$ فيعطي خطأ $0$ بدلاً من $\\frac{1}{6}$!',
            quiz: {
              question: 'ما هو مكافئ $\\ln(1+x)$ بجوار $x_0 = 0$؟',
              options: ['$1$', '$x$', '$x^2/2$', '$e^x$'],
              correct: 1,
              explanation: 'لأن $\\lim_{x\\to 0} \\frac{\\ln(1+x)}{x} = 1$.'
            }
          }
        ],
        theorems: [
          {
            name: 'Heine\'s Theorem (Uniform Continuity)',
            hypotheses: '$f$ دالة مستمرة على مجال مغلق ومحدود $[a, b]$.',
            conclusion: '$f$ مستمرة بانتظام (Uniformly continuous) على $[a, b]$.',
            arabicMeaning: 'على المجال المغلق والمحدود، لا توجد قفزات ولا تباعد لانهائي في الميل.',
            proofSteps: ['تُبرهن بالخلف باستخدام مبرهنة بولزانو-فايرشتراس.'],
            application: 'التمرين 11 من TD 4.'
          }
        ],
        exercises: [
          {
            id: 'td4-ex14',
            type: 'original',
            label: 'TD 4 — Exercise 14',
            statement: 'Prove that the equation $(1 - x)\\cos x = \\sin x$ has at least one solution in $]0, 1[$.',
            objective: 'تطبيق مبرهنة القيم الوسطى (IVT).',
            concepts: ['الاستمرارية', 'تغيير الإشارة'],
            steps: [
              'نضع $f(x) = (1 - x)\\cos x - \\sin x$، وهي مستمرة على $[0, 1]$.',
              '$f(0) = 1 > 0$ و $f(1) = -\\sin 1 < 0$.',
              'بما أن $f(0)f(1) < 0$، فحسب IVT يوجد $c \\in ]0, 1[$ بحيث $f(c) = 0$.'
            ],
            finalAnswer: 'للمعادلة حل واحد على الأقل في $]0, 1[$.'
          }
        ],
        summary: {
          definitions: ['النهاية، الاستمرارية، التمديد بالاستمرارية، الاستمرارية المنتظمة، ليبشيتز، $O, o, \\sim$.'],
          theorems: ['IVT، فايرشتراس، هاين، الدالة العكسية المستمرة.'],
          formulas: ['$\\lim_{x\\to 0}\\frac{\\sin x}{x} = 1$', '$\\lim_{x\\to 0}\\frac{1-\\cos x}{x^2} = \\frac{1}{2}$'],
          mistakes: ['جمع أو طرح المكافئات مباشرة.']
        }
      },
      {
        id: 'ch5',
        number: 5,
        title: 'Differentiable Functions',
        titleAr: 'الدوال القابلة للاشتقاق',
        titleFr: 'Fonctions dérivables',
        sourcePdf: 'Chapter 5.pdf',
        tdPdf: 'TD 4.pdf',
        intro: {
          overview: 'يدرس هذا الفصل المشتق الأول والمشتقات المتتالية، صفوف القابلية للاشتقاق $C^n$، صيغة لايبنتز، المبرهنات الأساسية (فيرما، رول، القيمة الوسطى، قاعدة لوبيتال)، التقعر والتحدب ونقاط الانعطاف.',
          whyStudy: 'الاشتقاق هو الأداة الرئيسية لتحسين الدوال (Optimization) ودراسة سرعة التغير في الهندسة والذكاء الاصطناعي.',
          importance: 'ضروري في دراسة النشر المحدود (Taylor Expansion) والتكامل.',
          prerequisites: ['الفصل 4: النهايات والاستمرارية'],
          objectives: [
            'حساب المشتقات وكتابة معادلة المماس.',
            'تطبيق صيغة لايبنتز للمشتق النوني للجداء.',
            'استخدام مبرهنات رول وMVT وقاعدة لوبيتال.',
            'تحديد التقعر والتحدب ونقاط الانعطاف.'
          ]
        },
        sections: [
          {
            id: 'ch5-s1',
            title: '1. Derivative, Leibniz Formula & Classes Cⁿ',
            titleAr: 'الاشتقاق وصيغة لايبنتز وصفوف Cⁿ',
            titleFr: 'Dérivée, formule de Leibniz et classes Cⁿ',
            content: `تكون $f$ قابلة للاشتقاق عند $x_0$ إذا وُجدت نهاية منتهية:
$$f'(x_0) = \\lim_{x \\to x_0} \\frac{f(x) - f(x_0)}{x - x_0}$$
**صيغة لايبنتز (Leibniz Formula):**
$$(fg)^{(n)}(x_0) = \\sum_{k=0}^{n} C_n^k f^{(n-k)}(x_0) g^{(k)}(x_0)$$
**التسلسل الصارم للصفوف:** $C^\\infty(I) \\subsetneq \\cdots \\subsetneq C^1(I) \\subsetneq C^0(I)$.`,
            example: {
              question: 'احسب المشتق الثالث للدالة $h(x) = x^2 e^x$ بصيغة لايبنتز.',
              given: '$f(x) = x^2$, $g(x) = e^x$, $n = 3$.',
              required: '$h^{(3)}(x)$.',
              steps: [
                '$f\' = 2x, f\'\' = 2, f^{(3)} = 0$ وجميع مشتقات $e^x$ هي $e^x$.',
                '$(x^2 e^x)^{(3)} = 0 + 3(2)e^x + 3(2x)e^x + x^2 e^x = (x^2 + 6x + 6)e^x$.'
              ],
              answer: '$(x^2 + 6x + 6)e^x$.',
              why: 'تختصر صيغة لايبنتز الوقت عندما يكون أحد العاملين كثير حدود.'
            },
            commonMistake: 'الاعتقاد أن الاستمرارية تستلزم القابلية للاشتقاق (مثال مضاد: $f(x) = |x|$ عند الصفر).',
            quiz: {
              question: 'أي دالة مستمرة على $\\mathbb{R}$ لكنها غير قابلة للاشتقاق عند $0$؟',
              options: ['$x^2$', '$|x|$', '$\\sin x$', '$e^x$'],
              correct: 1,
              explanation: 'المشتق الأيمن لـ $|x|$ عند $0$ يساوي $1$ والأيسر يساوي $-1$.'
            }
          },
          {
            id: 'ch5-s2',
            title: '2. Rolle, MVT, L\'Hôpital & Inflection Points',
            titleAr: 'رول، التزايدات المنتهية، لوبيتال والانعطاف',
            titleFr: 'Rolle, accroissements finis, Hôpital et inflexion',
            content: `- **مبرهنة رول (Rolle):** إذا كانت $f$ مستمرة على $[a, b]$ وقابلة للاشتقاق على $]a, b[$ و $f(a)=f(b)$، فيوجد $c \\in ]a, b[$ بحيث $f'(c) = 0$.
- **مبرهنة التزايدات المنتهية (MVT):** يوجد $c \\in ]a, b[$ بحيث $f(b) - f(a) = f'(c)(b - a)$.
- **قاعدة لوبيتال:** لحساب حالات $\\frac{0}{0}$ و $\\frac{\\infty}{\\infty}$.
- **نقطة الانعطاف (Inflection point):** نقطة ينعدم عندها $f''$ (أو لا يوجد) مع **تغيير إشارة** $f''$.`,
            example: {
              question: 'احسب $\\lim_{x \\to \\infty} \\frac{x^2}{e^x}$ بقاعدة لوبيتال.',
              given: 'حالة عدم تعيين $\\frac{\\infty}{\\infty}$.',
              required: 'إيجاد النهاية.',
              steps: ['نشتق البسط والمقام مرتين: $\\lim \\frac{2x}{e^x} = \\lim \\frac{2}{e^x} = 0$.'],
              answer: '$0$.',
              why: 'نمو الدالة الأسية أسرع من أي كثير حدود.'
            },
            commonMistake: 'تطبيق قاعدة لوبيتال دون التحقق من أن الحالة فعلاً $\\frac{0}{0}$ أو $\\frac{\\infty}{\\infty}$.',
            quiz: {
              question: 'متى تكون $(x_0, f(x_0))$ نقطة انعطاف لدالة قابلة للاشتقاق مرتين؟',
              options: ['إذا كان $f\'(x_0)=0$', 'إذا كان $f\'\'(x_0)=0$ وتغيّرت إشارتها', 'إذا كان $f(x_0)=0$', 'إذا كانت موجبة'],
              correct: 1,
              explanation: 'الشرط الكافي يتطلب انعدام المشتق الثاني وتغيّر إشارته (تغيّر التقعر).'
            }
          }
        ],
        theorems: [
          {
            name: 'Rolle\'s Theorem & Mean Value Theorem',
            hypotheses: '$f$ مستمرة على $[a, b]$ وقابلة للاشتقاق على $]a, b[$.',
            conclusion: 'يوجد $c \\in ]a, b[$ بحيث $f(b) - f(a) = f\'(c)(b - a)$.',
            arabicMeaning: 'يوجد على الأقل موضع يكون فيه المماس موازياً للوتر الواصل بين طرفي المنحنى.',
            proofSteps: ['نعرّف الدالة المساعدة $g(x) = f(x) - f(a) - \\frac{f(b)-f(a)}{b-a}(x-a)$.', 'نطبق مبرهنة رول على $g$ لأن $g(a)=g(b)=0$.'],
            application: 'إثبات المتراجحات وتقدير الأخطاء.'
          }
        ],
        exercises: [
          {
            id: 'ch5-ai-1',
            type: 'ai',
            label: 'AI-Generated Practice',
            statement: 'Find the inflection points of $f(x) = x^4 - 4x^2$.',
            objective: 'إيجاد نقاط الانعطاف بدراسة إشارة المشتق الثاني.',
            concepts: ['المشتق الثاني', 'تغيير الإشارة'],
            steps: ['$f\'(x) = 4x^3 - 8x$.', '$f\'\'(x) = 12x^2 - 8 = 0 \\iff x = \\pm \\sqrt{\\frac{2}{3}}$.', 'يتغيرت الإشارة عند القيمتين إذن هما نقطتا انعطاف.'],
            finalAnswer: '$x = \\pm \\sqrt{\\frac{2}{3}}$.'
          }
        ],
        summary: {
          definitions: ['المشتق، المماس، الصف $C^n$، القيم الحدية، التحدب والتقعر، نقطة الانعطاف.'],
          theorems: ['فيرما، رول، MVT، لايبنتز، لوبيتال.'],
          formulas: ['$(fg)^{(n)} = \\sum_{k=0}^n C_n^k f^{(n-k)} g^{(k)}$', '$y = f\'(x_0)(x - x_0) + f(x_0)$'],
          mistakes: ['اعتبار $f\'(x_0)=0$ شرطاً كافياً لوجود قيمة حدية (مثال مضاد $x^3$).']
        }
      }
    ]
  },
  {
    id: 'modelisation',
    title: 'Modélisation',
    titleAr: 'النمذجة',
    titleFr: 'Modélisation',
    university: 'University of Kasdi Merbah Ouargla — First Year Engineer of Computer Science',
    description: 'وحدة النمذجة جاهزة لاستقبال ملفات PDF (Cours & TD). يمكن للمدير (Admin) رفع الدروس لتحليلها تلقائياً بالذكاء الاصطناعي وبناء الفصول والتمارين.',
    color: 'emerald',
    icon: 'layers',
    chapters: []
  }
];

const INITIAL_EXAMS = [
  {
    id: 'exam-ch1',
    moduleId: 'analysis-1',
    chapterId: 'ch1',
    title: 'Chapter 1 Exam: Real Numbers',
    durationMinutes: 20,
    difficulty: 'University Level',
    questions: [
      { id: 'q1', type: 'mcq', text: 'What is the value of $E(-3.2)$?', options: ['$-3$', '$-4$', '$3$', '$4$'], correct: 1, points: 4, explanation: 'By definition $E(x) \\le x < E(x)+1$, so $-4 \\le -3.2 < -3 \\implies E(-3.2) = -4$.' },
      { id: 'q2', type: 'tf', text: 'True or False: For $A = ]0, 1[$, the supremum $\\sup A = 1$ exists, and $\\max A = 1$.', options: ['True', 'False'], correct: 1, points: 4, explanation: 'False! $\\sup A = 1$ exists, but $1 \\notin ]0, 1[$, so $\\max A$ does NOT exist.' },
      { id: 'q3', type: 'mcq', text: 'Which of the following numbers is irrational?', options: ['$0.123123\\ldots$', '$\\frac{22}{7}$', '$\\sqrt{2}$', '$1.5$'], correct: 2, points: 4, explanation: '$\\sqrt{2}$ cannot be written as $p/q$ with $p \\in \\mathbb{Z}, q \\in \\mathbb{N}^*$.' },
      { id: 'q4', type: 'written', text: 'Briefly explain why $x = 1 + \\sqrt{2}$ is irrational using proof by contradiction.', points: 8, rubric: 'Assume $x \\in \\mathbb{Q}$, deduce $\\sqrt{2} = x - 1 \\in \\mathbb{Q}$, contradiction.' }
    ]
  },
  {
    id: 'exam-final-analysis1',
    moduleId: 'analysis-1',
    chapterId: null,
    title: 'Final Analysis 1 Comprehensive Exam',
    durationMinutes: 60,
    difficulty: 'Final Exam',
    questions: [
      { id: 'fa1', type: 'mcq', text: 'What is the modulus and argument of $z = 1 + i$?', options: ['$\\sqrt{2}, \\frac{\\pi}{4}$', '$2, \\frac{\\pi}{4}$', '$\\sqrt{2}, \\frac{\\pi}{2}$', '$1, \\frac{\\pi}{3}$'], correct: 0, points: 4, explanation: '$|z| = \\sqrt{1^2+1^2} = \\sqrt{2}$ and $\\arg(z) = \\frac{\\pi}{4}$.' },
      { id: 'fa2', type: 'mcq', text: 'If $(u_n)$ is a Cauchy sequence in $\\mathbb{R}$, then:', options: ['It diverges', 'It is bounded and converges', 'It is strictly increasing', 'None'], correct: 1, points: 4, explanation: 'Since $\\mathbb{R}$ is complete, every Cauchy sequence in $\\mathbb{R}$ is bounded and convergent.' },
      { id: 'fa3', type: 'mcq', text: 'Compute $\\lim_{x \\to 0} \\frac{1 - \\cos x}{x^2}$:', options: ['$0$', '$1$', '$\\frac{1}{2}$', '$2$'], correct: 2, points: 4, explanation: 'Remarkable limit / equivalent: $1 - \\cos x \\sim_0 x^2/2 \\implies 1/2$.' },
      { id: 'fa4', type: 'tf', text: 'True or False: Every continuous function on $\\mathbb{R}$ is differentiable at every point.', options: ['True', 'False'], correct: 1, points: 4, explanation: 'False! Counterexample: $f(x) = |x|$ is continuous at $0$ but not differentiable at $0$.' },
      { id: 'fa5', type: 'written', text: 'State Rolle\'s Theorem with all three hypotheses and its conclusion.', points: 4, rubric: 'Continuous on $[a,b]$, differentiable on $]a,b[$, $f(a)=f(b)$ $\\implies \\exists c \\in ]a,b[, f\'(c)=0$.' }
    ]
  },
  {
    id: 'exam-final-modelisation',
    moduleId: 'modelisation',
    chapterId: null,
    title: 'Final Modélisation Exam (Template)',
    durationMinutes: 45,
    difficulty: 'Ready for Admin',
    questions: [
      { id: 'fm1', type: 'mcq', text: 'This exam will automatically populate once Modélisation PDFs are uploaded by the Admin.', options: ['Understood', 'Ready'], correct: 0, points: 10, explanation: 'Upload your Modélisation Cours/TD in the Admin Dashboard to generate tailored questions.' }
    ]
  }
];

const INITIAL_USERS = [
  { id: 'u-admin', username: 'admin', name: 'Platform Owner (Admin)', email: 'admin@studyhub.dz', role: 'admin', status: 'active', registeredAt: '2026-01-10', progress: 100, examsCompleted: 0, mustChangePassword: true },
  { id: 'u-s1', username: 'amine_cs', name: 'Amine Benali', email: 'amine@ukmo.dz', role: 'student', status: 'active', registeredAt: '2026-02-14', progress: 65, examsCompleted: 3, mustChangePassword: false },
  { id: 'u-s2', username: 'sara_eng', name: 'Sara Khelifi', email: 'sara@ukmo.dz', role: 'student', status: 'active', registeredAt: '2026-03-01', progress: 42, examsCompleted: 1, mustChangePassword: false },
];

// ============================================================================
// 4. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  useKaTeXLoader();

  // Theme
  const [darkMode, setDarkMode] = useState(true);

  // Navigation State
  const [view, setView] = useState('home'); // home | auth | chapter | student-dashboard | admin-dashboard | exam-player
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Data State (in-memory with clean persistence feel)
  const [modules, setModules] = useState(INITIAL_MODULES);
  const [exams, setExams] = useState(INITIAL_EXAMS);
  const [users, setUsers] = useState(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState(null);
  const [adminPasswordChanged, setAdminPasswordChanged] = useState(false);

  // Analytics State
  const [analytics, setAnalytics] = useState({
    totalVisitors: 1248,
    uniqueVisitors: 412,
    todayVisitors: 38,
    weekVisitors: 184,
    monthVisitors: 690,
    activeUsers: 19,
    chapterViews: { ch1: 310, ch2: 245, ch3: 190, ch4: 155, ch5: 120 },
  });

  // Active Learning State
  const [activeModuleId, setActiveModuleId] = useState('analysis-1');
  const [activeChapterId, setActiveChapterId] = useState('ch1');
  const [chapterTab, setChapterTab] = useState('intro'); // intro | sections | examples | theorems | td | summary | quiz | completion
  const [completedSections, setCompletedSections] = useState({});
  const [completedChapters, setCompletedChapters] = useState({});
  const [examResults, setExamResults] = useState([
    { id: 'res-1', examId: 'exam-ch1', examTitle: 'Chapter 1 Exam: Real Numbers', userId: 'u-s1', score: 16, total: 20, date: '2026-03-10' }
  ]);

  // Exam Player State
  const [activeExamId, setActiveExamId] = useState(null);
  const [examAnswers, setExamAnswers] = useState({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [examTimeLeft, setExamTimeLeft] = useState(1200);
  const [aiGradingText, setAiGradingText] = useState({});

  // Auth Form State
  const [authMode, setAuthMode] = useState('login'); // login | register | recover
  const [authForm, setAuthForm] = useState({ username: '', name: '', email: '', password: '' });
  const [authMessage, setAuthMessage] = useState(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  // AI Tutor Chat State
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorMessages, setTutorMessages] = useState([
    {
      role: 'assistant',
      text: 'مرحباً بك! أنا أستاذك الذكي في **University Study Hub**. اسألني أي سؤال حول هذا الفصل بالعربية أو الإنجليزية أو الفرنسية، وسأشرحه لك خطوة بخطوة مع المعادلات! 🎓'
    }
  ]);
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);

  // Admin Dashboard State
  const [adminTab, setAdminTab] = useState('analytics'); // analytics | users | courses | exams
  const [userSearch, setUserSearch] = useState('');
  const [uploadStatus, setUploadStatus] = useState(null);
  const [uploadTargetModule, setUploadTargetModule] = useState('modelisation');
  const [uploadDocType, setUploadDocType] = useState('Cours PDF');

  // Toast notifications (never use alert/confirm)
  const [toast, setToast] = useState(null);
  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Increment visitor counter on mount
  useEffect(() => {
    setAnalytics((prev) => ({
      ...prev,
      totalVisitors: prev.totalVisitors + 1,
      todayVisitors: prev.todayVisitors + 1,
    }));
  }, []);

  // Countdown timer for active exam
  useEffect(() => {
    if (view !== 'exam-player' || examSubmitted || !activeExamId) return;
    const timer = setInterval(() => {
      setExamTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [view, examSubmitted, activeExamId]);

  const activeModule = useMemo(() => modules.find((m) => m.id === activeModuleId) || modules[0], [modules, activeModuleId]);
  const activeChapter = useMemo(() => activeModule?.chapters?.find((c) => c.id === activeChapterId) || activeModule?.chapters?.[0], [activeModule, activeChapterId]);
  const activeExam = useMemo(() => exams.find((e) => e.id === activeExamId), [exams, activeExamId]);

  // Handlers
  const openChapter = (modId, chId) => {
    setActiveModuleId(modId);
    setActiveChapterId(chId);
    setChapterTab('intro');
    setView('chapter');
    setSidebarOpen(false);
    setAnalytics((prev) => ({
      ...prev,
      chapterViews: {
        ...prev.chapterViews,
        [chId]: (prev.chapterViews[chId] || 0) + 1,
      },
    }));
  };

  const handleToggleSectionComplete = (secId) => {
    setCompletedSections((prev) => ({ ...prev, [secId]: !prev[secId] }));
    showToast('تم تحديث تقدمك بنجاح');
  };

  const handleMarkChapterComplete = (chId) => {
    setCompletedChapters((prev) => ({ ...prev, [chId]: true }));
    showToast('أحسنت! تم إتمام الفصل بنجاح 🎉');
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthMessage(null);

    if (authMode === 'recover') {
      setAuthMessage({ type: 'success', text: 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني (وضع تجريبي).' });
      return;
    }

    if (authMode === 'register') {
      if (!authForm.username || !authForm.email || !authForm.password) {
        setAuthMessage({ type: 'error', text: 'يرجى ملء جميع الحقول المطلوبة.' });
        return;
      }
      const newUser = {
        id: `u-${Date.now()}`,
        username: authForm.username.trim(),
        name: authForm.name.trim() || authForm.username.trim(),
        email: authForm.email.trim(),
        role: 'student',
        status: 'active',
        registeredAt: new Date().toISOString().split('T')[0],
        progress: 0,
        examsCompleted: 0,
        mustChangePassword: false,
      };
      setUsers((prev) => [...prev, newUser]);
      setCurrentUser(newUser);
      setView('student-dashboard');
      showToast(`مرحباً بك يا ${newUser.name}! تم إنشاء حسابك بنجاح.`);
      return;
    }

    // Login
    const uname = authForm.username.trim();
    const pwd = authForm.password;
    if (uname === 'admin' && pwd === 'Admin@2026_MySite!') {
      const adminObj = users.find((u) => u.username === 'admin');
      setCurrentUser(adminObj);
      setView('admin-dashboard');
      if (!adminPasswordChanged) setShowPasswordModal(true);
      showToast('تم تسجيل الدخول كمسؤول (Admin).');
      return;
    }

    const found = users.find((u) => (u.username === uname || u.email === uname) && u.role === 'student');
    if (found && pwd.length >= 4) {
      if (found.status === 'disabled') {
        setAuthMessage({ type: 'error', text: 'تم تعطيل هذا الحساب من طرف المسؤول.' });
        return;
      }
      setCurrentUser(found);
      setView('student-dashboard');
      showToast(`مرحباً بعودتك يا ${found.name}!`);
      return;
    }

    setAuthMessage({ type: 'error', text: 'بيانات الدخول غير صحيحة. يمكنك إنشاء حساب طالب جديد أو استخدام بياناتك المسجلة.' });
  };

  const handleAskTutor = async (e) => {
    e?.preventDefault();
    if (!tutorInput.trim() || tutorLoading) return;

    const userMsg = tutorInput.trim();
    setTutorInput('');
    setTutorMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setTutorLoading(true);

    const ctx = activeChapter
      ? `Current module: ${activeModule?.title}. Chapter ${activeChapter.number}: ${activeChapter.title} (${activeChapter.titleAr}). Reference PDF: ${activeChapter.sourcePdf}.`
      : 'University Study Hub (Analysis 1 & Modélisation).';

    const reply = await callGeminiAPI({
      prompt: userMsg,
      systemInstruction: `You are an expert university professor at University of Kasdi Merbah Ouargla teaching first-year Computer Science engineering students. Explain clearly in Arabic, keep mathematical/technical terms in English, and include French terms in parentheses when helpful. Use LaTeX with $...$ for inline and $$...$$ for block formulas. ${ctx}`
    });

    setTutorMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    setTutorLoading(false);
  };

  const startExam = (exam) => {
    setActiveExamId(exam.id);
    setExamAnswers({});
    setExamSubmitted(false);
    setAiGradingText({});
    setExamTimeLeft((exam.durationMinutes || 20) * 60);
    setView('exam-player');
  };

  const submitExam = () => {
    if (!activeExam) return;
    let score = 0;
    let total = 0;
    activeExam.questions.forEach((q) => {
      total += q.points || 1;
      if (q.type === 'mcq' || q.type === 'tf') {
        if (examAnswers[q.id] === q.correct) score += q.points || 1;
      } else if (q.type === 'written') {
        if ((examAnswers[q.id] || '').trim().length > 15) score += Math.round((q.points || 4) * 0.75);
      }
    });

    setExamSubmitted(true);
    const result = {
      id: `res-${Date.now()}`,
      examId: activeExam.id,
      examTitle: activeExam.title,
      userId: currentUser?.id || 'guest',
      score,
      total,
      date: new Date().toISOString().split('T')[0],
    };
    setExamResults((prev) => [result, ...prev]);
    showToast(`تم تصحيح الامتحان! نتيجتك: ${score} / ${total}`);
  };

  const handleAiGradeWritten = async (q) => {
    const answer = examAnswers[q.id] || '';
    if (!answer.trim()) {
      showToast('اكتب إجابتك أولاً قبل طلب التقييم الذكي.', 'error');
      return;
    }
    setAiGradingText((prev) => ({ ...prev, [q.id]: 'جاري التقييم...' }));
    const res = await callGeminiAPI({
      prompt: `Question: ${q.text}\nRubric: ${q.rubric}\nStudent Answer: ${answer}\nGrade this out of ${q.points} points and explain in Arabic with English math terms.`,
      systemInstruction: 'You are a strict yet encouraging university math professor grading an exam answer.'
    });
    setAiGradingText((prev) => ({ ...prev, [q.id]: res }));
  };

  const handleSimulatedPdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus({ state: 'processing', msg: `جاري تحليل الملف "${file.name}" بالذكاء الاصطناعي واستخراج الفصول...` });

    setTimeout(() => {
      const targetMod = modules.find((m) => m.id === uploadTargetModule);
      const newChNum = (targetMod?.chapters?.length || 0) + 1;
      const newChapter = {
        id: `${uploadTargetModule}-ch-${Date.now()}`,
        number: newChNum,
        title: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
        titleAr: `فصل مستخرج تلقائياً: ${file.name.replace(/\.[^/.]+$/, '')}`,
        titleFr: uploadDocType,
        sourcePdf: file.name,
        tdPdf: file.name,
        intro: {
          overview: `تم استخراج هذا المحتوى تلقائياً من الملف المرفوع **${file.name}**. يمكن للمدير مراجعته وتعديله.`,
          whyStudy: 'مرجع جامعي مرفوع مباشرة من طرف الإدارة.',
          importance: 'متكامل مع منهجية التدريس التفاعلية ذات الثمانية أقسام.',
          prerequisites: ['المفاهيم الأساسية للوحدة'],
          objectives: ['فهم التعريفات والنظريات الواردة في الملف', 'حل التمارين المرتبطة خطوة بخطوة']
        },
        sections: [
          {
            id: `sec-${Date.now()}`,
            title: '1. Extracted Core Concept',
            titleAr: 'المفهوم الأساسي المستخرج',
            titleFr: 'Concept principal extrait',
            content: `محتوى مستخرج من **${file.name}**. يمكنك تعديل النص والمعادلات أو سؤال الأستاذ الذكي لشرح أي فقرة بتفصيل أوسع.`,
            example: {
              question: 'مثال تطبيقي مستخلص من المستند.',
              given: 'المعطيات الأولية.',
              required: 'إيجاد الحل التفصيلي.',
              steps: ['تحديد التعريف المناسب.', 'تطبيق النظرية بدقة.'],
              answer: 'تم الحل بنجاح.',
              why: 'يرتبط مباشرة بمحتوى الملف المرفوع.'
            },
            commonMistake: 'راجع شروط تطبيق النظرية قبل البدء.',
            quiz: {
              question: 'هل تم ربط هذا الملف بنجاح مع وحدة ' + (targetMod?.title || '') + '؟',
              options: ['نعم، جاهز للدراسة', 'لا'],
              correct: 0,
              explanation: 'تمت إضافة الفصل بنجاح إلى المنصة.'
            }
          }
        ],
        theorems: [],
        exercises: [],
        summary: {
          definitions: ['راجع التعريفات الأساسية في الملف المرفوع.'],
          theorems: [],
          formulas: [],
          mistakes: []
        }
      };

      setModules((prev) =>
        prev.map((m) =>
          m.id === uploadTargetModule ? { ...m, chapters: [...m.chapters, newChapter] } : m
        )
      );
      setUploadStatus({ state: 'done', msg: `✅ تم استخراج وإضافة "${file.name}" إلى وحدة ${targetMod?.title} بنجاح!` });
      showToast('تم تحليل الملف وإضافة الفصل الجديد');
    }, 1500);
  };

  // Wrapper classes for Dark/Light theme
  const themeClass = darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const totalSectionsCount = modules[0].chapters.reduce((sum, c) => sum + c.sections.length, 0);
  const doneSectionsCount = Object.values(completedSections).filter(Boolean).length;
  const overallProgress = Math.min(100, Math.round((doneSectionsCount / Math.max(1, totalSectionsCount)) * 100));

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${themeClass}`}
      style={{ fontFamily: "'Cairo', 'Inter', system-ui, sans-serif" }}
    >
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-2xl border bg-slate-900 text-white border-slate-700 animate-bounce">
          <CheckCircle2 className={`w-5 h-5 ${toast.type === 'error' ? 'text-rose-400' : 'text-emerald-400'}`} />
          <span className="text-sm font-medium">{toast.msg}</span>
        </div>
      )}

      {/* Admin First Login Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-500">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg">تحديث كلمة مرور المسؤول</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">مطلوب أمنياً بعد أول تسجيل دخول</p>
              </div>
            </div>
            <input
              type="password"
              placeholder="أدخل كلمة المرور الجديدة القوية"
              value={newPasswordInput}
              onChange={(e) => setNewPasswordInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowPasswordModal(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                لاحقاً
              </button>
              <button
                onClick={() => {
                  if (newPasswordInput.length < 8) {
                    showToast('يجب أن تكون كلمة المرور 8 أحرف على الأقل', 'error');
                    return;
                  }
                  setAdminPasswordChanged(true);
                  setShowPasswordModal(false);
                  showToast('تم تحديث كلمة مرور المسؤول بنجاح');
                }}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                حفظ التغيير
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* STICKY HEADER                                                      */}
      {/* ================================================================== */}
      <header className="sticky top-0 z-40 h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl px-4 lg:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={() => setView('home')}
            className="flex items-center gap-2.5 font-extrabold text-lg tracking-tight"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="hidden sm:inline bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 bg-clip-text text-transparent">
              University Study Hub
            </span>
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
          <button
            onClick={() => setView('home')}
            className={`px-3 py-2 rounded-lg transition ${view === 'home' ? 'bg-indigo-500/10 text-indigo-500' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
          >
            الرئيسية
          </button>
          <button
            onClick={() => openChapter('analysis-1', 'ch1')}
            className={`px-3 py-2 rounded-lg transition ${view === 'chapter' && activeModuleId === 'analysis-1' ? 'bg-indigo-500/10 text-indigo-500' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
          >
            Analysis 1
          </button>
          <button
            onClick={() => setView('student-dashboard')}
            className={`px-3 py-2 rounded-lg transition ${view === 'student-dashboard' ? 'bg-indigo-500/10 text-indigo-500' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
          >
            لوحة الطالب
          </button>
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => setView('admin-dashboard')}
              className={`px-3 py-2 rounded-lg transition flex items-center gap-1.5 ${view === 'admin-dashboard' ? 'bg-amber-500/15 text-amber-500' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-500'}`}
            >
              <Shield className="w-4 h-4" /> Admin
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Toggle Dark / Light Mode"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          {currentUser ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-500">
                {currentUser.name}
              </span>
              <button
                onClick={() => {
                  setCurrentUser(null);
                  setView('home');
                  showToast('تم تسجيل الخروج.');
                }}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-rose-500/10 hover:text-rose-500 transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setAuthMode('login');
                setView('auth');
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/20 transition"
            >
              <LogIn className="w-4 h-4" /> تسجيل الدخول
            </button>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* ================================================================== */}
        {/* SIDEBAR NAVIGATION (Modules & Chapters)                            */}
        {/* ================================================================== */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-30 w-72 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950/95 transform transition-transform duration-300 overflow-y-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        >
          <div className="p-4 space-y-6">
            <div className="flex items-center justify-between lg:hidden">
              <span className="font-bold text-sm">الوحدات والفصول</span>
              <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            {modules.map((mod) => (
              <div key={mod.id} className="space-y-1.5">
                <div className="flex items-center justify-between px-2 py-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {mod.title} • {mod.titleAr}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                    {mod.chapters.length}
                  </span>
                </div>

                {mod.chapters.length === 0 ? (
                  <div className="mx-2 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500">
                    جاهز لرفع ملفات PDF من لوحة المدير (Admin).
                  </div>
                ) : (
                  mod.chapters.map((ch) => {
                    const isActive = view === 'chapter' && activeChapterId === ch.id;
                    const isDone = completedChapters[ch.id];
                    return (
                      <button
                        key={ch.id}
                        onClick={() => openChapter(mod.id, ch.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-sm transition ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-300' : 'text-emerald-500'}`} />
                        ) : (
                          <BookOpen className="w-4 h-4 shrink-0 opacity-70" />
                        )}
                        <div className="truncate flex-1">
                          <div className="font-semibold truncate">Ch {ch.number}: {ch.title}</div>
                          <div className={`text-[11px] truncate ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
                            {ch.titleAr}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            ))}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
                الامتحانات النهائية
              </div>
              {exams.filter((e) => !e.chapterId).map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => startExam(ex)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm hover:bg-purple-500/10 hover:text-purple-400 transition text-left"
                >
                  <Trophy className="w-4 h-4 text-purple-500 shrink-0" />
                  <span className="truncate">{ex.title}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* ================================================================== */}
        {/* MAIN CONTENT AREA                                                  */}
        {/* ================================================================== */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {/* -------------------- 1. HOMEPAGE -------------------- */}
          {view === 'home' && (
            <div className="max-w-6xl mx-auto space-y-10">
              {/* Hero */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-purple-700 to-slate-900 p-8 sm:p-12 text-white shadow-2xl">
                <div className="absolute -top-24 -right-24 w-72 h-72 bg-cyan-400/20 rounded-full blur-3xl" />
                <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-indigo-400/20 rounded-full blur-3xl" />
                <div className="relative z-10 max-w-3xl space-y-5">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold border border-white/15">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    AI-Powered University Professor & Tutor • Ouargla
                  </span>
                  <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
                    مرحباً بك في <span className="text-cyan-300">University Study Hub</span>
                  </h1>
                  <p className="text-indigo-100 text-base sm:text-lg leading-relaxed" dir="rtl">
                    منصتك الجامعية الذكية لشرح مقرر <strong>Analysis 1 (التحليل الرياضي 1)</strong> و <strong>Modélisation (النمذجة)</strong> بالتفصيل الممل: تعاريف دقيقة، نظريات وبراهين مشروحة، حل جميع سلاسل TD 1–4، وأستاذ ذكاء اصطناعي متاح معك في كل فصل.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => openChapter('analysis-1', 'ch1')}
                      className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-bold shadow-lg hover:bg-indigo-50 transition flex items-center gap-2"
                    >
                      <Play className="w-4 h-4" /> ابدأ دراسة Analysis 1
                    </button>
                    <button
                      onClick={() => {
                        setAuthMode('register');
                        setView('auth');
                      }}
                      className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 font-semibold transition"
                    >
                      إنشاء حساب طالب
                    </button>
                  </div>
                </div>
              </div>

              {/* Modules Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                {modules.map((mod) => (
                  <div
                    key={mod.id}
                    className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-xl hover:border-indigo-500/40 transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-2xl ${mod.id === 'analysis-1' ? 'bg-indigo-500/15 text-indigo-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
                        {mod.id === 'analysis-1' ? <Sigma className="w-7 h-7" /> : <Layers className="w-7 h-7" />}
                      </div>
                      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                        {mod.chapters.length} فصول
                      </span>
                    </div>

                    <h2 className="text-2xl font-bold mb-1">
                      {mod.title} <span className="text-base font-normal text-slate-400">({mod.titleFr})</span>
                    </h2>
                    <div className="text-indigo-500 font-semibold mb-3">{mod.titleAr}</div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-5 leading-relaxed" dir="rtl">
                      {mod.description}
                    </p>

                    <div className="mb-5">
                      <div className="flex justify-between text-xs font-semibold mb-1.5">
                        <span>نسبة التقدم</span>
                        <span>{mod.id === 'analysis-1' ? `${overallProgress}%` : '0%'}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${mod.id === 'analysis-1' ? 'bg-indigo-500' : 'bg-emerald-500'}`}
                          style={{ width: `${mod.id === 'analysis-1' ? overallProgress : 0}%` }}
                        />
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (mod.chapters.length > 0) {
                          openChapter(mod.id, mod.chapters[0].id);
                        } else {
                          if (currentUser?.role === 'admin') {
                            setAdminTab('courses');
                            setView('admin-dashboard');
                          } else {
                            showToast('وحدة النمذجة جاهزة لرفع الملفات من طرف المدير (Admin).', 'error');
                          }
                        }
                      }}
                      className={`w-full py-2.5 rounded-xl font-semibold text-sm transition flex items-center justify-center gap-2 ${
                        mod.id === 'analysis-1'
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {mod.chapters.length > 0 ? 'تصفح الفصول والشرح الكامل' : 'رفع ملفات PDF (Admin)'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* 8-Part Teaching Methodology Banner */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Brain className="w-5 h-5 text-indigo-500" />
                  منهجية الأستاذ الذكي المكونة من 8 مراحل لكل فصل
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-medium">
                  {[
                    'A. مقدمة وأهداف الفصل',
                    'B. شرح تفصيلي لكل فقرة',
                    'C. أمثلة رياضية محلولة',
                    'D. مستكشف النظريات والبراهين',
                    'E. حلول سلاسل TD الأصلية',
                    'F. ملخص ومراجعة شاملة',
                    'G. اختبارات الفهم الفورية',
                    'H. إتمام الفصل والامتحان',
                  ].map((item, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* -------------------- 2. AUTHENTICATION VIEW -------------------- */}
          {view === 'auth' && (
            <div className="max-w-md mx-auto mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl">
              <div className="text-center mb-6">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center mx-auto mb-3">
                  <Shield className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold">
                  {authMode === 'login' ? 'تسجيل الدخول' : authMode === 'register' ? 'إنشاء حساب طالب' : 'استعادة كلمة المرور'}
                </h2>
                <p className="text-xs text-slate-500 mt-1">University Study Hub — Secure Portal</p>
              </div>

              {authMessage && (
                <div className={`p-3 rounded-xl text-xs mb-4 ${authMessage.type === 'error' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'}`}>
                  {authMessage.text}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode !== 'recover' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">اسم المستخدم (Username)</label>
                    <input
                      type="text"
                      required
                      value={authForm.username}
                      onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                {authMode === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">الاسم الكامل</label>
                    <input
                      type="text"
                      required
                      value={authForm.name}
                      onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                {(authMode === 'register' || authMode === 'recover') && (
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">البريد الإلكتروني</label>
                    <input
                      type="email"
                      required
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                {authMode !== 'recover' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">كلمة المرور</label>
                    <input
                      type="password"
                      required
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/20 transition"
                >
                  {authMode === 'login' ? 'دخول' : authMode === 'register' ? 'تسجيل' : 'إرسال رابط الاستعادة'}
                </button>
              </form>

              <div className="flex items-center justify-between mt-5 text-xs text-slate-500">
                <button
                  onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                  className="hover:text-indigo-500 font-semibold"
                >
                  {authMode === 'login' ? 'إنشاء حساب جديد؟' : 'لديك حساب بالفعل؟'}
                </button>
                <button onClick={() => setAuthMode('recover')} className="hover:text-indigo-500">
                  نسيت كلمة المرور؟
                </button>
              </div>
            </div>
          )}

          {/* -------------------- 3. CHAPTER VIEW (8-PART AI PROFESSOR) -------------------- */}
          {view === 'chapter' && activeChapter && (
            <div className="max-w-5xl mx-auto space-y-6">
              {/* Chapter Header */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-indigo-500 mb-1">
                    <span>{activeModule.title}</span>
                    <span>/</span>
                    <span>Chapter {activeChapter.number}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                      Ref: {activeChapter.sourcePdf}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold">{activeChapter.title}</h1>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                    {activeChapter.titleAr} — <span className="italic">{activeChapter.titleFr}</span>
                  </p>
                </div>
                <button
                  onClick={() => setTutorOpen(true)}
                  className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold shadow-lg hover:opacity-95 transition"
                >
                  <Sparkles className="w-4 h-4" /> اسأل الأستاذ الذكي
                </button>
              </div>

              {/* 8-Part Navigation Tabs */}
              <div className="flex overflow-x-auto gap-1.5 pb-1">
                {[
                  { id: 'intro', label: 'A. Introduction' },
                  { id: 'sections', label: 'B. Section-by-Section' },
                  { id: 'examples', label: 'C. Examples' },
                  { id: 'theorems', label: 'D. Theorems & Proofs' },
                  { id: 'td', label: 'E. TD Exercises' },
                  { id: 'summary', label: 'F. Summary' },
                  { id: 'quiz', label: 'G. Quick Quiz' },
                  { id: 'completion', label: 'H. Completion' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setChapterTab(tab.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                      chapterTab === tab.id
                        ? 'bg-indigo-600 text-white shadow'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
                {chapterTab === 'intro' && (
                  <div className="space-y-6" dir="rtl">
                    <div>
                      <h2 className="text-xl font-bold mb-2">حول هذا الفصل</h2>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        <MathText text={activeChapter.intro.overview} />
                      </p>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/20">
                        <h3 className="font-bold text-indigo-500 mb-1.5">لماذا ندرس هذا الفصل؟</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{activeChapter.intro.whyStudy}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/20">
                        <h3 className="font-bold text-purple-500 mb-1.5">أهميته في المقياس</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{activeChapter.intro.importance}</p>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bold mb-2">المكتسبات القبلية (Prerequisites)</h3>
                      <ul className="list-disc list-inside space-y-1 text-sm text-slate-600 dark:text-slate-300">
                        {activeChapter.intro.prerequisites.map((p, i) => (
                          <li key={i}><MathText text={p} /></li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-bold mb-2">أهداف التعلم (Learning Objectives)</h3>
                      <ul className="space-y-2">
                        {activeChapter.intro.objectives.map((o, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            <MathText text={o} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {chapterTab === 'sections' && (
                  <div className="space-y-8">
                    {activeChapter.sections.map((sec) => {
                      const done = completedSections[sec.id];
                      return (
                        <div key={sec.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-lg font-bold">{sec.title}</h3>
                              <p className="text-xs text-indigo-500">{sec.titleAr} — {sec.titleFr}</p>
                            </div>
                            <button
                              onClick={() => handleToggleSectionComplete(sec.id)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                done ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                              }`}
                            >
                              {done ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                              {done ? 'تمت الدراسة' : 'تحديد كمكتمل'}
                            </button>
                          </div>
                          <div className="text-sm sm:text-base whitespace-pre-line leading-relaxed" dir="rtl">
                            <MathText text={sec.content} />
                          </div>
                          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs sm:text-sm" dir="rtl">
                            <strong className="text-amber-500">⚠️ خطأ شائع يجب تجنبه: </strong>
                            <MathText text={sec.commonMistake} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {chapterTab === 'examples' && (
                  <div className="space-y-6" dir="rtl">
                    {activeChapter.sections.map((sec) => (
                      <div key={sec.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="text-xs font-bold text-indigo-500">{sec.title}</div>
                        <h3 className="font-bold text-base"><MathText text={sec.example.question} /></h3>
                        <div className="grid sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70"><strong>المعطيات:</strong> <MathText text={sec.example.given} /></div>
                          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70"><strong>المطلوب:</strong> <MathText text={sec.example.required} /></div>
                        </div>
                        <ol className="list-decimal list-inside space-y-1.5 text-sm">
                          {sec.example.steps.map((st, idx) => (
                            <li key={idx}><MathText text={st} /></li>
                          ))}
                        </ol>
                        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-sm">
                          <strong className="text-emerald-500">الإجابة النهائية: </strong>
                          <MathText text={sec.example.answer} />
                        </div>
                        <p className="text-xs text-slate-500"><strong>لماذا تنجح الطريقة؟</strong> <MathText text={sec.example.why} /></p>
                      </div>
                    ))}
                  </div>
                )}

                {chapterTab === 'theorems' && (
                  <div className="space-y-6" dir="rtl">
                    {activeChapter.theorems.length === 0 ? (
                      <p className="text-sm text-slate-500">لا توجد نظريات مضافة بعد لهذا الفصل.</p>
                    ) : (
                      activeChapter.theorems.map((th, i) => (
                        <div key={i} className="p-5 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 space-y-3">
                          <h3 className="text-lg font-bold text-indigo-500">{th.name}</h3>
                          <p className="text-sm"><strong>المعنى البسيط:</strong> {th.arabicMeaning}</p>
                          <div className="grid sm:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-900"><strong>الفرضيات (Hypotheses):</strong> <MathText text={th.hypotheses} /></div>
                            <div className="p-3 rounded-lg bg-white dark:bg-slate-900"><strong>النتيجة (Conclusion):</strong> <MathText text={th.conclusion} /></div>
                          </div>
                          <div>
                            <strong className="text-sm block mb-1.5">خطوات البرهان:</strong>
                            <ol className="list-decimal list-inside space-y-1 text-sm">
                              {th.proofSteps.map((ps, j) => <li key={j}><MathText text={ps} /></li>)}
                            </ol>
                          </div>
                          <p className="text-xs text-slate-500"><strong>تطبيق:</strong> {th.application}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {chapterTab === 'td' && (
                  <div className="space-y-5">
                    {activeChapter.exercises.length === 0 ? (
                      <p className="text-sm text-slate-500">لا توجد تمارين TD مربوطة بعد.</p>
                    ) : (
                      activeChapter.exercises.map((ex) => (
                        <div key={ex.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${ex.type === 'original' ? 'bg-indigo-500/15 text-indigo-500' : 'bg-purple-500/15 text-purple-400'}`}>
                              {ex.type === 'original' ? `Original TD (${activeChapter.tdPdf})` : 'AI-Generated Practice'}
                            </span>
                            <span className="text-xs text-slate-400">{ex.label}</span>
                          </div>
                          <p className="font-semibold text-sm sm:text-base"><MathText text={ex.statement} /></p>
                          <div className="text-xs text-slate-500" dir="rtl">
                            <strong>الهدف:</strong> {ex.objective}
                          </div>
                          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1.5 text-sm" dir="rtl">
                            <strong className="block mb-1">الحل المفصل خطوة بخطوة:</strong>
                            {ex.steps.map((s, idx) => (
                              <div key={idx}>• <MathText text={s} /></div>
                            ))}
                            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 font-bold text-emerald-500">
                              النتيجة: <MathText text={ex.finalAnswer} />
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {chapterTab === 'summary' && (
                  <div className="grid sm:grid-cols-2 gap-4" dir="rtl">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                      <h4 className="font-bold text-indigo-500 mb-2">التعاريف الأساسية</h4>
                      <ul className="list-disc list-inside text-sm space-y-1">
                        {activeChapter.summary.definitions.map((d, i) => <li key={i}><MathText text={d} /></li>)}
                      </ul>
                    </div>
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                      <h4 className="font-bold text-purple-500 mb-2">أهم النظريات</h4>
                      <ul className="list-disc list-inside text-sm space-y-1">
                        {activeChapter.summary.theorems.map((t, i) => <li key={i}><MathText text={t} /></li>)}
                      </ul>
                    </div>
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                      <h4 className="font-bold text-cyan-500 mb-2">قوانين للحفظ</h4>
                      <ul className="list-disc list-inside text-sm space-y-1">
                        {activeChapter.summary.formulas.map((f, i) => <li key={i}><MathText text={f} /></li>)}
                      </ul>
                    </div>
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                      <h4 className="font-bold text-amber-500 mb-2">أخطاء متكررة</h4>
                      <ul className="list-disc list-inside text-sm space-y-1">
                        {activeChapter.summary.mistakes.map((m, i) => <li key={i}><MathText text={m} /></li>)}
                      </ul>
                    </div>
                  </div>
                )}

                {chapterTab === 'quiz' && (
                  <div className="space-y-6" dir="rtl">
                    {activeChapter.sections.map((sec) => (
                      <SectionQuizCard key={sec.id} section={sec} />
                    ))}
                  </div>
                )}

                {chapterTab === 'completion' && (
                  <div className="text-center py-6 space-y-5">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                      <Award className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-bold">إتمام الفصل {activeChapter.number}</h2>
                    <p className="text-sm text-slate-500 max-w-md mx-auto">
                      يمكنك الآن تأكيد إتمام هذا الفصل والانتقال بحرية إلى الفصل التالي أو خوض الامتحان التفاعلي للفصل.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <button
                        onClick={() => handleMarkChapterComplete(activeChapter.id)}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                      >
                        تأكيد إتمام الفصل ✓
                      </button>
                      {exams.find((e) => e.chapterId === activeChapter.id) && (
                        <button
                          onClick={() => startExam(exams.find((e) => e.chapterId === activeChapter.id))}
                          className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                        >
                          بدء امتحان الفصل
                        </button>
                      )}
                      {activeChapter.number < activeModule.chapters.length && (
                        <button
                          onClick={() => openChapter(activeModule.id, activeModule.chapters[activeChapter.number].id)}
                          className="px-6 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold"
                        >
                          الانتقال للفصل التالي →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* -------------------- 4. EXAM PLAYER -------------------- */}
          {view === 'exam-player' && activeExam && (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{activeExam.title}</h2>
                  <p className="text-xs text-slate-500">{activeExam.questions.length} أسئلة • {activeExam.difficulty}</p>
                </div>
                <div className={`px-4 py-2 rounded-xl font-mono font-bold text-lg flex items-center gap-2 ${examTimeLeft < 60 ? 'bg-rose-500/15 text-rose-500' : 'bg-indigo-500/15 text-indigo-500'}`}>
                  <Clock className="w-5 h-5" />
                  {formatTimer(examTimeLeft)}
                </div>
              </div>

              <div className="space-y-4">
                {activeExam.questions.map((q, idx) => (
                  <div key={q.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    <div className="flex justify-between text-xs font-semibold text-slate-400">
                      <span>Question {idx + 1} ({q.type.toUpperCase()})</span>
                      <span>{q.points} pts</span>
                    </div>
                    <p className="font-semibold"><MathText text={q.text} /></p>

                    {(q.type === 'mcq' || q.type === 'tf') && (
                      <div className="space-y-2">
                        {q.options.map((opt, oi) => {
                          const selected = examAnswers[q.id] === oi;
                          const isCorrect = examSubmitted && oi === q.correct;
                          const isWrong = examSubmitted && selected && oi !== q.correct;
                          return (
                            <button
                              key={oi}
                              disabled={examSubmitted}
                              onClick={() => setExamAnswers({ ...examAnswers, [q.id]: oi })}
                              className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition ${
                                isCorrect
                                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                                  : isWrong
                                  ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                                  : selected
                                  ? 'border-indigo-500 bg-indigo-500/10'
                                  : 'border-slate-200 dark:border-slate-700 hover:border-indigo-500/50'
                              }`}
                            >
                              <MathText text={opt} />
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {q.type === 'written' && (
                      <div className="space-y-2">
                        <textarea
                          rows={4}
                          disabled={examSubmitted}
                          value={examAnswers[q.id] || ''}
                          onChange={(e) => setExamAnswers({ ...examAnswers, [q.id]: e.target.value })}
                          placeholder="اكتب إجابتك الرياضية أو البرهان هنا..."
                          className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <button
                          onClick={() => handleAiGradeWritten(q)}
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-purple-500/15 text-purple-400 hover:bg-purple-500/25 flex items-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> تقييم الإجابة بالذكاء الاصطناعي
                        </button>
                        {aiGradingText[q.id] && (
                          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs" dir="rtl">
                            <MathText text={aiGradingText[q.id]} />
                          </div>
                        )}
                      </div>
                    )}

                    {examSubmitted && q.explanation && (
                      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
                        <strong>الحل التفصيلي:</strong> <MathText text={q.explanation} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setView('home')}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
                >
                  رجوع
                </button>
                {!examSubmitted && (
                  <button
                    onClick={submitExam}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg"
                  >
                    تسليم وتصحيح الامتحان
                  </button>
                )}
              </div>
            </div>
          )}

          {/* -------------------- 5. STUDENT DASHBOARD -------------------- */}
          {view === 'student-dashboard' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <h1 className="text-2xl font-bold">لوحة تحكم الطالب (Student Dashboard)</h1>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="نسبة التقدم الكلي" value={`${overallProgress}%`} icon={TrendingUp} color="indigo" />
                <StatCard label="الأقسام المكتملة" value={`${doneSectionsCount} / ${totalSectionsCount}`} icon={CheckCircle2} color="emerald" />
                <StatCard label="الفصول المكتملة" value={Object.values(completedChapters).filter(Boolean).length} icon={BookOpen} color="purple" />
                <StatCard label="الامتحانات المنجزة" value={examResults.length} icon={Award} color="amber" />
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <h2 className="font-bold text-lg mb-4">سجل نتائج الامتحانات</h2>
                {examResults.length === 0 ? (
                  <p className="text-sm text-slate-500">لم تقم بأي امتحان بعد.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2">الامتحان</th>
                          <th className="py-2">التاريخ</th>
                          <th className="py-2">النتيجة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {examResults.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800/50">
                            <td className="py-3 font-medium">{r.examTitle}</td>
                            <td className="py-3 text-slate-500">{r.date}</td>
                            <td className="py-3 font-bold text-emerald-500">{r.score} / {r.total}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* -------------------- 6. ADMIN DASHBOARD -------------------- */}
          {view === 'admin-dashboard' && (
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold flex items-center gap-2">
                    <Shield className="w-6 h-6 text-amber-500" /> Admin Control Center
                  </h1>
                  <p className="text-xs text-slate-500">إحصائيات الزوار، إدارة المستخدمين، رفع ملفات PDF، والامتحانات</p>
                </div>
                <div className="flex gap-1.5">
                  {['analytics', 'users', 'courses', 'exams'].map((t) => (
                    <button
                      key={t}
                      onClick={() => setAdminTab(t)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize transition ${
                        adminTab === t ? 'bg-amber-500 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {adminTab === 'analytics' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard label="إجمالي الزوار" value={analytics.totalVisitors} icon={Users} color="indigo" />
                    <StatCard label="الزوار الفريدون" value={analytics.uniqueVisitors} icon={Eye} color="cyan" />
                    <StatCard label="زوار اليوم" value={analytics.todayVisitors} icon={TrendingUp} color="emerald" />
                    <StatCard label="المستخدمون المسجلون" value={users.length} icon={GraduationCap} color="purple" />
                  </div>
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                    <h3 className="font-bold mb-4">أكثر الفصول دراسة (Most Studied Chapters)</h3>
                    <div className="space-y-3">
                      {Object.entries(analytics.chapterViews).map(([cid, count]) => (
                        <div key={cid} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span>Chapter {cid.replace('ch', '')} (Analysis 1)</span>
                            <span>{count} views</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full"
                              style={{ width: `${Math.min(100, (count / 350) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {adminTab === 'users' && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                  <div className="relative max-w-sm">
                    <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search users..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs uppercase text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2">Name</th>
                          <th className="py-2">Role</th>
                          <th className="py-2">Status</th>
                          <th className="py-2">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users
                          .filter((u) => u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.username.toLowerCase().includes(userSearch.toLowerCase()))
                          .map((u) => (
                            <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800/50">
                              <td className="py-3">
                                <div className="font-semibold">{u.name}</div>
                                <div className="text-xs text-slate-400">{u.email}</div>
                              </td>
                              <td className="py-3 uppercase text-xs font-bold">{u.role}</td>
                              <td className="py-3">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.status === 'active' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
                                  {u.status}
                                </span>
                              </td>
                              <td className="py-3 flex gap-2">
                                {u.role !== 'admin' && (
                                  <>
                                    <button
                                      onClick={() =>
                                        setUsers((prev) =>
                                          prev.map((x) => (x.id === u.id ? { ...x, status: x.status === 'active' ? 'disabled' : 'active' } : x))
                                        )
                                      }
                                      className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/20"
                                    >
                                      {u.status === 'active' ? 'Disable' : 'Activate'}
                                    </button>
                                    <button
                                      onClick={() => setUsers((prev) => prev.filter((x) => x.id !== u.id))}
                                      className="text-xs px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500"
                                    >
                                      Delete
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {adminTab === 'courses' && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                  <h3 className="font-bold text-lg">رفع ملفات Cours / TD وتحليلها بالذكاء الاصطناعي</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">اختر الوحدة (Module)</label>
                      <select
                        value={uploadTargetModule}
                        onChange={(e) => setUploadTargetModule(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                      >
                        {modules.map((m) => <option key={m.id} value={m.id}>{m.title} ({m.titleAr})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">نوع المستند</label>
                      <select
                        value={uploadDocType}
                        onChange={(e) => setUploadDocType(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                      >
                        <option>Cours PDF</option>
                        <option>TD PDF</option>
                        <option>Image / Notes</option>
                      </select>
                    </div>
                  </div>
                  <label className="block border-2 border-dashed border-indigo-500/40 rounded-2xl p-10 text-center cursor-pointer hover:bg-indigo-500/5 transition">
                    <FileUp className="w-10 h-10 text-indigo-500 mx-auto mb-3" />
                    <div className="font-semibold mb-1">اضغط هنا لرفع ملف PDF أو صورة</div>
                    <div className="text-xs text-slate-400">سيقوم النظام باستخراج الفصول وربطها بالمنهجية التفاعلية</div>
                    <input type="file" accept=".pdf,image/*" className="hidden" onChange={handleSimulatedPdfUpload} />
                  </label>
                  {uploadStatus && (
                    <div className={`p-3.5 rounded-xl text-sm ${uploadStatus.state === 'done' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-indigo-500/15 text-indigo-400'}`}>
                      {uploadStatus.msg}
                    </div>
                  )}
                </div>
              )}

              {adminTab === 'exams' && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                  <h3 className="font-bold text-lg">إدارة الامتحانات</h3>
                  <div className="space-y-3">
                    {exams.map((ex) => (
                      <div key={ex.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="font-bold">{ex.title}</div>
                          <div className="text-xs text-slate-400">{ex.questions.length} questions • {ex.durationMinutes} min</div>
                        </div>
                        <button
                          onClick={() => startExam(ex)}
                          className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                        >
                          معاينة
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ================================================================== */}
      {/* FLOATING LIVE AI PROFESSOR CHAT TUTOR (GEMINI API)                 */}
      {/* ================================================================== */}
      {!tutorOpen && (
        <button
          onClick={() => setTutorOpen(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-5 py-3.5 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold shadow-2xl shadow-indigo-500/40 hover:scale-105 transition"
        >
          <Bot className="w-5 h-5" />
          <span className="hidden sm:inline">AI Professor</span>
        </button>
      )}

      {tutorOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[400px] h-[540px] max-h-[80vh] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <div>
                <div className="font-bold text-sm">AI Professor Tutor</div>
                <div className="text-[10px] opacity-85">Powered by Gemini • Arabic / EN / FR</div>
              </div>
            </div>
            <button onClick={() => setTutorOpen(false)} className="p-1 rounded-lg hover:bg-white/20">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3" dir="rtl">
            {tutorMessages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}>
                <div
                  className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  <MathText text={msg.text} />
                </div>
              </div>
            ))}
            {tutorLoading && (
              <div className="text-xs text-slate-400 animate-pulse">الأستاذ الذكي يكتب الإجابة...</div>
            )}
          </div>

          <form onSubmit={handleAskTutor} className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              type="text"
              dir="rtl"
              placeholder="اسأل عن أي نظرية أو تمرين..."
              value={tutorInput}
              onChange={(e) => setTutorInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={tutorLoading}
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. HELPER SUB-COMPONENTS
// ============================================================================

const StatCard = ({ label, value, icon: Icon, color = 'indigo' }) => {
  const colors = {
    indigo: 'bg-indigo-500/15 text-indigo-500',
    emerald: 'bg-emerald-500/15 text-emerald-500',
    purple: 'bg-purple-500/15 text-purple-500',
    amber: 'bg-amber-500/15 text-amber-500',
    cyan: 'bg-cyan-500/15 text-cyan-500',
  };
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3.5">
      <div className={`p-3 rounded-xl ${colors[color] || colors.indigo}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-xs text-slate-500">{label}</div>
        <div className="text-xl font-extrabold">{value}</div>
      </div>
    </div>
  );
};

const SectionQuizCard = ({ section }) => {
  const [selected, setSelected] = useState(null);
  const answered = selected !== null;
  const correct = selected === section.quiz.correct;

  return (
    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
      <div className="text-xs font-bold text-indigo-500">{section.title}</div>
      <p className="font-semibold text-sm"><MathText text={section.quiz.question} /></p>
      <div className="grid sm:grid-cols-2 gap-2">
        {section.quiz.options.map((opt, idx) => (
          <button
            key={idx}
            onClick={() => setSelected(idx)}
            className={`px-3.5 py-2.5 rounded-xl border text-sm text-left transition ${
              answered && idx === section.quiz.correct
                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                : answered && idx === selected && !correct
                ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                : 'border-slate-200 dark:border-slate-700 hover:border-indigo-500/50'
            }`}
          >
            <MathText text={opt} />
          </button>
        ))}
      </div>
      {answered && (
        <div className={`p-3 rounded-xl text-xs ${correct ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
          <strong>{correct ? 'إجابة صحيحة! ' : 'إجابة غير صحيحة. '}</strong>
          <MathText text={section.quiz.explanation} />
        </div>
      )}
    </div>
  );
};
