/**
 * The questions people ask before they start.
 *
 * The FAQ lives here rather than inside the landing page for two reasons.
 *
 * First, it now has a page of its own: it was a section on the homepage
 * that nothing on the site linked to, so a customer who wanted to read the
 * questions had to know the homepage had them.
 *
 * Second, the copy came from a document. When the exact wording arrives,
 * this is the one place it changes, and the homepage and the page both
 * change with it.
 */
export interface Faq {
  q: string;
  a: string;
}

export const faqs: Faq[] = [
  {
    q: "What is Repairs & Other Services (ROS)?",
    a: "ROS is a local service for Glasgow’s West End that helps residents post home jobs and receive offers from local providers whose application ROS has reviewed. It’s built to make finding trusted help simpler and more transparent.",
  },
  {
    q: "Is it free to post a job?",
    a: "Yes. Customers can post jobs for free and compare offers from local providers before choosing who to hire.",
  },
  {
    q: "How are providers reviewed?",
    a: "Providers apply with their details, services, and areas. An admin reviews applications before a provider is approved to send offers on matching jobs. That review covers whether the profile is complete and suitable to publish. We do not guarantee qualifications, insurance, or checks unless a profile says so.",
  },
  {
    q: "Which areas do you cover?",
    a: "The pilot covers Glasgow’s West End and selected nearby areas. We work by postcode district and will expand after the pilot.",
  },
  {
    q: "What happens after I post a job?",
    a: "Your job appears to providers whose application ROS has reviewed and who match your category and area. They can send an offer. You review offers in your dashboard and choose the right provider.",
  },
  {
    q: "Can I leave a review or make a complaint?",
    a: "Yes. After a job is completed, you can leave a review from the job page. If something went wrong, you can make a complaint from your dashboard or the job page and our team will follow up.",
  },
  {
    q: "Do I need an account?",
    a: "You can browse the site as a guest. Find local help, read provider profiles and join the conversation in the community all work without an account. You’ll need one to post a job, send an offer, message through the platform, or manage your dashboard.",
  },
  {
    q: "How do I become a provider?",
    a: "Create an account and complete the provider application with your services, areas, and details. Once approved, you can browse matching jobs and send offers. Apply from the “Offer your services” link on the home page.",
  },
  {
    q: "What does “approved” mean?",
    a: "Approved means ROS has read the application: the profile is complete, the services and areas are listed, and there is at least one photo of the work. It is not a check on qualifications, insurance or identity. Everything a provider says about those things is their own declaration, and ROS does not verify it.",
  },
  {
    q: "Can I use both the customer and provider dashboards?",
    a: "Yes. One account can post customer jobs and, once approved, send offers. The header says which view you are looking at, and there is a switch beside it that moves between the two. Your choice is remembered when you sign back in.",
  },
  {
    q: "How do I get in touch?",
    a: "Use the contact form on the contact page, or email the support address in the footer. If something went wrong with a job or an offer, open the job and use the report form — that is what our team works from.",
  },
];
