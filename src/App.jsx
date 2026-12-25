import React, { useState, useEffect, useRef } from 'react';
import katex from 'katex';
import {
  BookOpen,
  GraduationCap,
  CheckCircle2,
  Lock,
  Unlock,
  FileText,
  Upload,
  BarChart3,
  Users,
  ShieldCheck,
  Sun,
  Moon,
  Clock,
  Award,
  MessageSquare,
  Send,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  LogOut,
  UserPlus,
  KeyRound,
  AlertCircle,
  Layers,
  Calculator,
  FileCheck,
  Trash2,
  Edit3,
  Plus,
  Search
} from 'lucide-react';

// ==========================================
// 1. مكون عرض المعادلات الرياضية عبر KaTeX
// ==========================================
const MathFormula = ({ tex, block = false, className = '' }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      try {
        katex.render(tex, containerRef.current, {
          throwOnError: false,
          displayMode: block,
          strict: false
        });
      } catch (e) {
        containerRef.current.textContent = tex;
      }
    }
  }, [tex, block]);

  return (
    <span
      ref={containerRef}
      dir="ltr"
      className={`inline-block font-mono ${block ? 'my-3 w-full text-center overflow-x-auto py-1' : 'mx-0.5'} ${className}`}
    />
  );
};

// ==========================================
// 2. البيانات الأكاديمية المستخرجة من ملفات المقياس
// ==========================================
const INITIAL_MODULES = [
  {
    id: 'analysis-1',
    title: 'Analysis 1 (التحليل الرياضي 1)',
    frenchTitle: 'Analyse 1',
    institution: 'University of Kasdi Merbah Ouargla — First year Engineer of Computer Science',
    author: 'M. Ben Attia',
    description:
      'المقياس الأساسي للسنة الأولى مهندس إعلام آلي: دراسة حقل الأعداد الحقيقية، الأعداد المركبة، المتتاليات العددية، الدوال العددية لمتغير حقيقي، النهايات، الاستمرارية، والاشتقاقية مع سلاسل TD 1 إلى TD 4.',
    chapters: [
      {
        id: 'ch-1',
        number: 1,
        title: 'The Field of Real Numbers (حقل الأعداد الحقيقية)',
        frenchTerm: 'Le corps des nombres réels',
        sourceDoc: 'chapter 1.pdf + TD 1.pdf',
        intro: {
          about:
            'تقديم الأعداد الحقيقية بأسلوب بديهي ومنظم، والتمييز بين الأعداد الناطقة والأعداد العشرية والأعداد غير الناطقة، ثم دراسة الترتيب والحدود العليا والسفلى وكثافة Q في R.',
          whyStudy:
            'تُعدّ بنية R وكثافة الأعداد الناطقة وغير الناطقة والحدود العليا (Supremum / Infimum) حجر الأساس لكل ما يلي في التحليل الرياضي من نهايات واستمرارية وتكامل.',
          importance:
            'يمثّل الفصل الأول المدخل النظري الصارم الذي ينقل الطالب من الحساب المدرسي إلى البرهان الرياضي الدقيق في السنة الأولى جامعي.',
          prerequisites: [
            'العمليات الأساسية على المجموعات (الاتحاد، التقاطع، الاحتواء، الفرق)',
            'العمليات الجبرية في N و Z و Q وحل المتراجحات البسيطة'
          ],
          objectives: [
            'التمييز بين العدد الناطق (Rational number) والعدد العشري (Decimal number) والعدد غير الناطق (Irrational number).',
            'تطبيق خصائص حقل R وعلاقات الترتيب الكلي (Total order relation) وخاصية أرخميدس (Archimedean property) والجزء الصحيح (Integer part).',
            'إثبات كثافة Q و R\\Q في R وحساب inf و sup و max و min للمجموعات العددية.'
          ]
        },
        sections: [
          {
            id: 'ch1-s1',
            title: 'Rational, Decimal, and Irrational Numbers (الأعداد الناطقة والعشرية وغير الناطقة)',
            concept:
              'نبدأ بتعريف مجموعة الأعداد الناطقة Q كأعداد يمكن كتابتها على شكل كسر p/q حيث p عدد صحيح وq عدد طبيعي غير معدوم، ثم نُعرّف الأعداد العشرية ونوضح متى تكون الكتابة العشرية منتهية أو دورية، وأخيراً نُبيّن وجود أعداد غير ناطقة مثل الجذر التربيعي لـ 2.',
            stepByStep: [
              'نرمز لمجموعة الأعداد الطبيعية غير المعدومة بالرمز N* = N \\ {0}.',
              'كل عدد ناطق r يُكتب على الصورة p/q مع p ∈ Z و q ∈ N*.',
              'العدد العشري (Decimal number) هو عدد يُكتب على الشكل a / 10^n حيث a ∈ Z و n ∈ N.',
              'العدد يكون ناطقاً إذا وفقط إذا امتلك كتابة عشرية منتهية أو دورية متكررة (Periodic decimal writing).'
            ],
            definitions: [
              {
                term: 'Rational Numbers (الأعداد الناطقة)',
                math: '\\mathbb{Q} = \\left\\{ r = \\frac{p}{q} \\;\\middle|\\; p \\in \\mathbb{Z},\\; q \\in \\mathbb{N}^* \\right\\}',
                explanation:
                  'مجموعة الأعداد التي يمكن التعبير عنها كنسبة بين عدد صحيح p وعدد طبيعي غير معدوم q.'
              },
              {
                term: 'Decimal Numbers (الأعداد العشرية)',
                math: '\\text{Numbers of the form } \\frac{a}{10^n}, \\quad a \\in \\mathbb{Z},\\; n \\in \\mathbb{N}',
                explanation:
                  'حالة خاصة من الأعداد الناطقة يكون فيها المقام قوة صحيحة موجبة للعدد 10.'
              }
            ],
            theorems: [
              {
                name: 'Proposition 1 — Characterization of Rational Numbers',
                condition: 'يُطبّق على أي عدد حقيقي لمعرفة طبيعته العشرية أو الناطقة.',
                statement:
                  'يكون العدد ناطقاً (Rational) إذا وفقط إذا قبل كتابة عشرية منتهية أو دورية (Periodic or finite decimal writing).',
                proofSteps: [
                  'في الاتجاه المباشر: عند قسمة p على q، تكون البواقي الممكنة محصورة بين 0 و q-1، وهي مجموعة منتهية، لذا إما أن ينتهي الباقي إلى الصفر فتكون الكتابة منتهية، أو يتكرر باقٍ سابق فتتكرر الأرقام دورياً.',
                  'في الاتجاه العكسي: إذا كانت الكتابة العشرية دورية بدور طوله k، نضرب في 10^k ونطرح لإزالة الجزء الدوري فنحصل على نسبة عددين صحيحين، أي عدد ينتمي إلى Q.'
                ]
              },
              {
                name: 'Proposition 2 & 3 — Irrationality of √2 and Density of Irrationals',
                condition: 'يُستخدم لإثبات أن √2 ∉ Q وأن بين كل عددين ناطقين يوجد عدد غير ناطق.',
                statement:
                  'إن العدد √2 غير ناطق (√2 ∉ Q)، وبين أي عددين ناطقين r < r\' يوجد دائماً عدد غير ناطق.',
                proofSteps: [
                  'لإثبات √2 ∉ Q بالخلف: نفترض أن √2 = p/q بكسر مختزل (p و q أوليان فيما بينهما)، فنجد p^2 = 2q^2، أي p^2 زوجي وبالتالي p زوجي (p = 2k)، فينتج 4k^2 = 2q^2 أي q^2 = 2k^2، فيكون q زوجياً أيضاً، وهو تناقض مع كونهما أوليين فيما بينهما.',
                  'لكل r < r\' في Q، نضع x = r + (√2 / 2)(r\' - r). بما أن 0 < √2/2 < 1 و(√2/2)(r\' - r) ∉ Q، فإن x عدد غير ناطق يقع بين r و r\'.'
                ]
              }
            ],
            formulas: [
              { symbol: 'r = p/q', meaning: 'الصيغة الكسرية للعدد الناطق حيث p ∈ Z و q ∈ N*.' },
              { symbol: 'a / 10^n', meaning: 'صيغة العدد العشري حيث a ∈ Z و n ∈ N.' },
              { symbol: '√2 ∉ Q', meaning: 'الجذر التربيعي لاثنين عدد غير ناطق (Irrational number).' }
            ],
            examples: [
              {
                level: 'أساسي',
                problem: 'أثبت أن العدد الدوري x = 1.234234... ينتمي إلى Q (وفق Exercice 1 من الفصل الأول).',
                given: 'x = 1.234234... حيث يتكرر المقطع 234 دورياً كل 3 مراتب.',
                required: 'كتابة x على شكل p/q مع p ∈ Z و q ∈ N* واستنتاج أنه ينتمي إلى Q.',
                steps: [
                  'نضرب الطرفين في 1000 لأن طول الدور 3: 1000x = 1234.234234...',
                  'نطرح x من 1000x: 1000x - x = 1234.234234... - 1.234234...',
                  'نحصل على 999x = 1233، ومنه x = 1233 / 999 (ويُبسّط إلى 137 / 111).'
                ],
                answer: 'x = 1233 / 999 = 137 / 111 ∈ Q',
                whyItWorks:
                  'الطرح أزال الجزء العشري المتكرر غير المنتهي تماماً وحوّل العدد إلى نسبة عددين صحيحين.'
              },
              {
                level: 'جامعي متقدم',
                problem: 'إذا كان x ∈ Q و y ∉ Q، فأثبت أن x + y ∉ Q، وإذا كان x ≠ 0 فإن xy ∉ Q (وفق TD 1 - Exercice 1).',
                given: 'x ∈ Q و y ∈ R \\ Q.',
                required: 'إثبات أن x + y ∉ Q، وأن xy ∉ Q عندما x ≠ 0.',
                steps: [
                  'بالبرهان بالخلف للمجموع: نفترض أن z = x + y ∈ Q. بما أن Q مغلق تحت الطرح، فإن y = z - x ∈ Q، وهو تناقض مع y ∉ Q.',
                  'بالبرهان بالخلف للجداء مع x ≠ 0: نفترض أن w = xy ∈ Q. بما أن x ≠ 0 فإن 1/x ∈ Q، ومنه y = w · (1/x) ∈ Q، وهو تناقض.'
                ],
                answer: 'x + y ∉ Q دائماً، و xy ∉ Q لكل x ∈ Q*',
                whyItWorks:
                  'لو كان المجموع أو الجداء ناطقاً لاستطعنا استرجاع y كعدد ناطق باستخدام خصائص الحقل Q.'
              }
            ],
            mistakes: [
              'الاعتقاد بأن كل عدد مكتوب بفاصلة عشرية هو عدد عشري (Decimal): العدد 1/3 = 0.333... ناطق ولكنه ليس عشرياً لأنه لا يُكتب على شكل a/10^n.',
              'نسيان شرط q ≠ 0 أو q ∈ N* عند تعريف العدد الناطق.'
            ],
            connection:
              'يمهّد هذا القسم مباشرة للتمثيل الهندسي للأعداد الحقيقية على المستقيم العددي والانتقال إلى خصائص الحقل (R, +, ×).',
            miniQuiz: [
              {
                type: 'mcq',
                question: 'أي من الأعداد التالية يُعدّ عدداً عشرياً (Decimal number) حسب التعريف 1.2؟',
                options: ['1.234', '1/3', '√2', 'π'],
                correctIndex: 0,
                explanation: '1.234 = 1234 / 10^3 يُكتب على شكل a / 10^n مع a ∈ Z و n ∈ N.'
              },
              {
                type: 'tf',
                question: 'صحيح أم خطأ: مجموع عدد ناطق وعدد غير ناطق يكون دائماً عدداً غير ناطق.',
                options: ['صحيح (True)', 'خطأ (False)'],
                correctIndex: 0,
                explanation: 'لو كان مجموعهما ناطقاً لكان طرح العدد الناطق منه يعطي عدداً ناطقاً، وهو مستحيل.'
              }
            ]
          },
          {
            id: 'ch1-s2',
            title: 'Order, Archimedean Property, Integer Part & Bounds (الترتيب، أرخميدس، الجزء الصحيح، والحدود)',
            concept:
              'دراسة علاقة الترتيب الكلي في R، وتوسيع الخط إلى R بار (إضافة -∞ و +∞)، ثم خاصية أرخميدس التي تضمن وجود عدد طبيعي أكبر من أي عدد حقيقي، وتعريف الجزء الصحيح E(x) والقيمة المطلقة، وأخيراً المجموعات المحدودة والحد الأعلى (Supremum) والحد الأدنى (Infimum).',
            stepByStep: [
              'علاقة الترتيب R على مجموعة E تحقق الانعكاس (Reflexivity)، التضاد (Antisymmetry)، والتعدي (Transitivity)، وتكون كلية إذا قُورن أي عنصرين.',
              'نعرّف R بار = R ∪ {-∞, +∞} مع -∞ ≤ x ≤ +∞ لكل x.',
              'خاصية أرخميدس: لكل x ∈ R يوجد n ∈ N بحيث n > x، مما يتيح تعريف الجزء الصحيح E(x) تحقق E(x) ≤ x < E(x) + 1.',
              'نفرق بين الحد الأعلى الميجوري (Majorant) والحد الأدنى المينوري (Minorant) وبين sup A و inf A و max A و min A.'
            ],
            definitions: [
              {
                term: 'Integer Part — الجزء الصحيح (Partie entière)',
                math: 'E(x) \\le x < E(x) + 1, \\quad E(x) \\in \\mathbb{Z}',
                explanation:
                  'العدد الصحيح الوحيد الذي يقل عن أو يساوي x بينما يزيد عنه العدد الصحيح التالي له مباشرة.'
              },
              {
                term: 'Supremum & Infimum — الحد الأعلى والحد الأدنى (Borne supérieure / inférieure)',
                math: '\\sup A = \\min\\{M \\in \\mathbb{R} \\mid \\forall x \\in A,\\; x \\le M\\}, \\quad \\inf A = \\max\\{m \\in \\mathbb{R} \\mid \\forall x \\in A,\\; x \\ge m\\}',
                explanation:
                  'أصغر الميجورات (Majorants) هو sup A، وأكبر المينورات (Minorants) هو inf A، وقد ينتميان للمجموعة أو لا.'
              }
            ],
            theorems: [
              {
                name: 'Archimedean Property & Density of Q in R (خاصية أرخميدس وكثافة Q)',
                condition: 'تُطبّق على أي عدد حقيقي أو أي فترة مفتوحة غير خالية في R.',
                statement:
                  '∀x ∈ R, ∃n ∈ N : n > x. كما أن Q كثيف في R: بين أي عددين حقيقيين a < b يوجد عدد ناطق (بل عدد لا نهائي من الأعداد الناطقة).',
                proofSteps: [
                  'باستخدام خاصية أرخميدس على 1/(b - a) (لـ a < b)، نجد عدداً صحيحاً موجباً q بحيث q > 1/(b - a)، أي 1/q < b - a.',
                  'نختار p = E(aq) + 1، فنجد p/q محصوراً بين a و b، وهو عدد ناطق.'
                ]
              },
              {
                name: 'Bounds of Union, Sum, and Difference (خصائص sup و inf للاتحاد والمجموع والفرق)',
                condition: 'لمجموعتين غير خاليتين ومحدودتين A و B في R.',
                statement:
                  'sup(A ∪ B) = max(sup A, sup B)، inf(A + B) = inf A + inf B، و sup(A - B) = sup A - inf B.',
                proofSteps: [
                  'لكل x ∈ A و y ∈ B نعلم أن x ≤ sup A و y ≤ sup B، إذن x + y ≤ sup A + sup B، مما يثبت أن sup A + sup B حد أعلى لـ A + B.',
                  'بتطبيق خاصية ε > 0 نُبيّن أنه لا يوجد حد أعلى أصغر من sup A + sup B، فيتحقق التساوي.'
                ]
              }
            ],
            formulas: [
              { symbol: '|x| = max(x, -x)', meaning: 'القيمة المطلقة للعدد الحقيقي x وتمثّل المسافة إلى 0.' },
              { symbol: '{x} = x - E(x)', meaning: 'الجزء الكسري (Fractional part) ويحقق دائماً 0 ≤ {x} < 1.' },
              { symbol: 'sup(A - B) = sup A - inf B', meaning: 'الحد الأعلى للفرق يساوي الحد الأعلى للأول ناقص الحد الأدنى للثاني.' }
            ],
            examples: [
              {
                level: 'أساسي',
                problem: 'احسب E(2.853)، E(-3.5)،
