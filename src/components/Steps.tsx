import type { Messages } from "@/lib/i18n";
import { Icon } from "./icons";

/** The three steps from sign-up to reading, used on the help page and the sign-in page. */
export function Steps({ t, variant = "cards" }: { t: Messages; variant?: "cards" | "art" }) {
  const steps = [
    { icon: <Icon.Users />, title: t.step1Title, text: t.step1Text },
    { icon: <Icon.Bag />, title: t.step2Title, text: t.step2Text },
    { icon: <Icon.Infinity />, title: t.step3Title, text: t.step3Text },
  ];
  return (
    <ol className={`steps steps-${variant}`}>
      {steps.map((step, index) => (
        <li key={step.title}>
          <span className="step-icon">
            {step.icon}
            <span className="step-num num">{index + 1}</span>
          </span>
          <div>
            <strong>{step.title}</strong>
            <p>{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
