/**
 * The public copy and configuration the admin can change.
 *
 * Each entry says what the setting controls, where a customer sees it, and
 * gives a plain description in place of the internal key name. The key is
 * still shown for reference, because that is what appears in the audit
 * history.
 */
export interface SettingDefinition {
  key: string;
  label: string;
  /** What the setting controls, in the admin's own words. */
  controls: string;
  /** Where a customer or provider sees this text. */
  appearsOn: string;
  type: "text" | "textarea" | "boolean" | "choice";
  choices?: Array<{ value: string; label: string }>;
  placeholder?: string;
  /** The copy used when nothing has been set. */
  fallback: string;
}

export const SETTING_DEFINITIONS: SettingDefinition[] = [
  {
    key: "pilot_notice",
    label: "Pilot area notice",
    controls:
      "The message shown when someone searches an area ROS has not reached yet. It explains that ROS is still starting in the West End and offers the waitlist.",
    appearsOn: "Find help, when the postcode is outside the pilot area.",
    type: "textarea",
    fallback:
      "We are starting in Glasgow's West End and selected university communities. More areas will follow.",
  },
  {
    key: "support_email",
    label: "Support email address",
    controls:
      "The mailbox that receives enquiries from the contact form, and the address customers are told to reply to. Set this to a real inbox you monitor before the pilot goes live; a placeholder is never shown to the public.",
    appearsOn:
      "Contact us page, the footer, and the reply-to address on automated emails.",
    type: "text",
    placeholder: "support@yourdomain.co.uk",
    fallback: "",
  },
  {
    key: "provider_independence_notice",
    label: "Provider independence notice",
    controls:
      "The wording that explains ROS does not guarantee a provider's qualifications, insurance or checks, and that providers are independent businesses.",
    appearsOn: "Every public provider profile.",
    type: "textarea",
    fallback:
      "Providers are independent. We do not guarantee qualifications, insurance or checks unless a profile says so.",
  },
  {
    key: "review_turnaround",
    label: "Provider review turnaround",
    controls:
      "How long you promise to review a provider application. The review queue measures applications against this number and flags anything older as overdue.",
    appearsOn:
      "Provider dashboard and the provider application page. The review queue also uses it as the overdue threshold.",
    type: "text",
    placeholder: "We usually review provider applications within 2 working days.",
    fallback: "We usually review provider applications within 2 working days.",
  },
  {
    key: "reapprove_on_key_change",
    label: "Re-approve providers after a material change",
    controls:
      "When on, a provider who changes their trading name or provider type goes back to pending review, and their live profile pauses until you approve them again.",
    appearsOn:
      "Applies when a provider edits their profile. It is not shown to customers.",
    type: "choice",
    choices: [
      { value: "true", label: "Yes, send the profile back for review" },
      { value: "false", label: "No, keep the profile live" },
    ],
    fallback: "true",
  },
  {
    key: "analytics_provider",
    label: "Analytics",
    controls:
      "Turns on the first-party, cookie-free usage counter. It records page views, searches, jobs posted and provider applications. No IP address, no user id and no third-party script is stored.",
    appearsOn:
      "Not shown to customers. The Analytics tab reads the events this switch collects.",
    type: "choice",
    choices: [
      { value: "off", label: "Off, do not collect anything" },
      { value: "first-party", label: "On, first party and cookie free" },
    ],
    fallback: "off",
  },
];

export function settingDefinition(key: string) {
  return SETTING_DEFINITIONS.find((setting) => setting.key === key);
}

/**
 * The settings that are grouped together on the settings page, in the order
 * an admin would want to work through them.
 */
export const SETTINGS_SECTIONS = [
  {
    title: "What customers read",
    description:
      "Copy that appears on the public site. Every change takes effect immediately.",
    keys: ["pilot_notice", "support_email", "provider_independence_notice"],
  },
  {
    title: "How the pilot runs",
    description:
      "The rules the admin area applies to provider applications and analytics.",
    keys: ["review_turnaround", "reapprove_on_key_change", "analytics_provider"],
  },
] as const;
