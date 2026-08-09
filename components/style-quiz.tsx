"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from "lucide-react";
import { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from "react";

type ProfileId = "quiet" | "radiant" | "after-dark" | "unbound";

type QuizOption = {
  label: string;
  note: string;
  profile: ProfileId;
};

const questions: Array<{ eyebrow: string; title: string; options: QuizOption[] }> = [
  {
    eyebrow: "01 / Your energy",
    title: "How should the room remember you?",
    options: [
      { label: "Quietly exact", note: "Soft power, immaculate detail", profile: "quiet" },
      { label: "Lit from within", note: "Warm, celebratory, magnetic", profile: "radiant" },
      { label: "After dark", note: "Sculpted, sensual, cinematic", profile: "after-dark" },
      { label: "Rule breaker", note: "Unexpected, young, self-authored", profile: "unbound" },
    ],
  },
  {
    eyebrow: "02 / The moment",
    title: "Where are you dressing to arrive?",
    options: [
      { label: "A beautiful workday", note: "Presence without performance", profile: "quiet" },
      { label: "A wedding in light", note: "Ritual, movement, celebration", profile: "radiant" },
      { label: "An evening entrance", note: "Low light and high impact", profile: "after-dark" },
      { label: "Wherever the night goes", note: "Spontaneous and impossible to copy", profile: "unbound" },
    ],
  },
  {
    eyebrow: "03 / The line",
    title: "Which silhouette feels most like you?",
    options: [
      { label: "Long and fluid", note: "Ease, drape, clean movement", profile: "quiet" },
      { label: "Layered and luminous", note: "Volume with hand-finished light", profile: "radiant" },
      { label: "Close and sculpted", note: "A precise, confident line", profile: "after-dark" },
      { label: "Relaxed and re-cut", note: "Denim, tailoring, new proportions", profile: "unbound" },
    ],
  },
  {
    eyebrow: "04 / The light",
    title: "Choose the colour that pulls you closer.",
    options: [
      { label: "Ivory glow", note: "Luminous, calm, enduring", profile: "quiet" },
      { label: "Champagne and jewel", note: "Zari, rose, ceremonial colour", profile: "radiant" },
      { label: "Wine and midnight", note: "Deep colour, sharper contrast", profile: "after-dark" },
      { label: "Indigo and electric", note: "Youthful colour with an edge", profile: "unbound" },
    ],
  },
];

const profiles: Record<ProfileId, {
  name: string;
  eyebrow: string;
  description: string;
  href: string;
  palette: string[];
}> = {
  quiet: {
    name: "The Luminous Minimalist",
    eyebrow: "Your LUMIÈRE code / Quiet",
    description: "You choose restraint with intent: fluid ivory, exact tailoring and details that reward a closer look.",
    href: "/search?q=ivory&sort=featured",
    palette: ["#f7f2e9", "#d0a0a8", "#b9975b"],
  },
  radiant: {
    name: "The Modern Celebrant",
    eyebrow: "Your LUMIÈRE code / Radiant",
    description: "You dress for movement and memory: jewel tones, luminous handwork and a silhouette made for celebration.",
    href: "/search?occasion=festive&sort=featured",
    palette: ["#b9975b", "#6b2f45", "#d0a0a8"],
  },
  "after-dark": {
    name: "The Midnight Auteur",
    eyebrow: "Your LUMIÈRE code / After dark",
    description: "You prefer a cinematic entrance: wine, midnight plum and sculpted lines that hold the light after sunset.",
    href: "/search?occasion=evening&sort=featured",
    palette: ["#21171d", "#6b2f45", "#b9975b"],
  },
  unbound: {
    name: "The New-Rule Romantic",
    eyebrow: "Your LUMIÈRE code / Unbound",
    description: "You mix instinct with irreverence: denim beside drape, unexpected proportions and pieces that refuse one genre.",
    href: "/search?category=denim&sort=newest",
    palette: ["#27384d", "#f7f2e9", "#d0a0a8"],
  },
};

export function resolveStyleProfile(answers: ProfileId[]) {
  const order: ProfileId[] = ["quiet", "radiant", "after-dark", "unbound"];
  const score = new Map(order.map((profile) => [profile, 0]));
  answers.forEach((profile) => score.set(profile, (score.get(profile) ?? 0) + 1));
  return order.reduce((winner, profile) => {
    const winnerScore = score.get(winner) ?? 0;
    const profileScore = score.get(profile) ?? 0;
    if (profileScore > winnerScore) return profile;
    if (profileScore === winnerScore && answers.indexOf(profile) < answers.indexOf(winner)) {
      return profile;
    }
    return winner;
  }, answers[0] ?? "quiet");
}

export function StyleQuiz() {
  const pathname = usePathname();
  const dialogTitleId = useId();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<ProfileId[]>([]);
  const [resultId, setResultId] = useState<ProfileId | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const current = questions[step];
  const result = useMemo(() => resultId ? profiles[resultId] : null, [resultId]);
  const hiddenForJourney = pathname.startsWith("/checkout") || pathname.startsWith("/order/");

  useEffect(() => {
    const openFromEditorial = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const trigger = event.target.closest<HTMLElement>("[data-style-quiz-open]");
      if (!trigger) return;
      event.preventDefault();
      setOpen(true);
    };
    document.addEventListener("click", openFromEditorial);
    return () => document.removeEventListener("click", openFromEditorial);
  }, []);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const opener = launcherRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const selector = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
    const focusable = () =>
      Array.from(dialog?.querySelectorAll<HTMLElement>(selector) ?? []).filter(
        (element) => element.getClientRects().length > 0,
      );
    window.requestAnimationFrame(() => focusable()[0]?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const currentIndex = items.indexOf(document.activeElement as HTMLElement);
      const nextIndex = event.shiftKey
        ? currentIndex <= 0 ? items.length - 1 : currentIndex - 1
        : currentIndex < 0 || currentIndex === items.length - 1 ? 0 : currentIndex + 1;
      event.preventDefault();
      items[nextIndex]?.focus();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      opener?.focus();
    };
  }, [open]);

  const choose = (profile: ProfileId) => {
    const nextAnswers = [...answers.slice(0, step), profile];
    setAnswers(nextAnswers);
    if (step === questions.length - 1) {
      setResultId(resolveStyleProfile(nextAnswers));
      return;
    }
    setStep((currentStep) => currentStep + 1);
  };

  const restart = () => {
    setAnswers([]);
    setStep(0);
    setResultId(null);
  };

  return (
    <>
      {!hiddenForJourney && (
        <button
          ref={launcherRef}
          className="style-quiz-launcher"
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Sparkles aria-hidden="true" size={15} strokeWidth={1.5} />
          <span>Find your LUMIÈRE</span>
        </button>
      )}
      {open && (
        <div className="style-quiz-layer">
          <button
            className="style-quiz-backdrop"
            type="button"
            aria-label="Close style quiz"
            onClick={() => setOpen(false)}
          />
          <section
            ref={dialogRef}
            className="style-quiz-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
          >
            <div className="style-quiz-dialog__beam" aria-hidden="true" />
            <header className="style-quiz-dialog__topline">
              <span>LUMIÈRE / Style code</span>
              <button type="button" aria-label="Close style quiz" onClick={() => setOpen(false)}>
                <X aria-hidden="true" size={20} strokeWidth={1.35} />
              </button>
            </header>

            {result ? (
              <div className="style-quiz-result">
                <div className="style-quiz-result__index" aria-hidden="true">YOU</div>
                <p className="eyebrow">{result.eyebrow}</p>
                <h2 id={dialogTitleId}>{result.name}</h2>
                <p>{result.description}</p>
                <div className="style-quiz-result__palette" aria-label="Your colour palette">
                  {result.palette.map((colour) => (
                    <i key={colour} style={{ backgroundColor: colour }} />
                  ))}
                </div>
                <div className="style-quiz-result__actions">
                  <Link href={result.href} onClick={() => setOpen(false)}>
                    Shop your edit <ArrowRight aria-hidden="true" size={15} />
                  </Link>
                  <button type="button" onClick={restart}>Retake the quiz</button>
                </div>
              </div>
            ) : (
              <div className="style-quiz-question">
                <div className="style-quiz-progress" aria-label={`Question ${step + 1} of ${questions.length}`}>
                  <span>{String(step + 1).padStart(2, "0")} / {String(questions.length).padStart(2, "0")}</span>
                  <i style={{ "--quiz-progress": `${((step + 1) / questions.length) * 100}%` } as CSSProperties} />
                </div>
                <p className="eyebrow">{current.eyebrow}</p>
                <h2 id={dialogTitleId}>{current.title}</h2>
                <div className="style-quiz-options" role="group" aria-label={current.title}>
                  {current.options.map((option, index) => (
                    <button
                      key={option.label}
                      type="button"
                      aria-pressed={answers[step] === option.profile}
                      onClick={() => choose(option.profile)}
                    >
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <b>{option.label}</b>
                      <small>{option.note}</small>
                      {answers[step] === option.profile && <Check aria-hidden="true" size={16} />}
                    </button>
                  ))}
                </div>
                {step > 0 && (
                  <button
                    className="style-quiz-back"
                    type="button"
                    onClick={() => {
                      setStep((currentStep) => currentStep - 1);
                      setAnswers((currentAnswers) => currentAnswers.slice(0, -1));
                    }}
                  >
                    <ArrowLeft aria-hidden="true" size={14} /> Previous question
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
