import { Link } from 'react-router-dom';

const sections: [string, string[]][] = [
  ['1. Orders', [
    'All orders are subject to product availability and confirmation.',
    'Orders will be processed upon successful payment, where applicable.',
    'Customised cakes and desserts may require advance booking.',
    'Actual products may slightly vary in colour, design and appearance from displayed images.',
  ]],
  ['2. Cancellations', [
    'Cancellation requests must be made before order preparation begins.',
    'Customised and personalised orders cannot be cancelled once preparation has started.',
    'Sugarplum Patisserie reserves the right to cancel orders due to unforeseen circumstances, with a full refund where applicable.',
  ]],
  ['3. Refunds & Returns', [
    'Due to the perishable nature of our products, returns are generally not accepted.',
    'Refunds or replacements may be provided for damaged, incorrect or defective products.',
    'Customers should report product-related concerns with supporting photographs as soon as possible.',
    'Approved refunds will be processed through the original payment method.',
  ]],
  ['4. Delivery', [
    'Delivery timings are estimates and may vary due to external circumstances.',
    'Customers are responsible for providing accurate delivery addresses and contact details.',
  ]],
  ['5. Allergies & Food Safety', [
    'Products may contain milk, eggs, nuts, gluten and other allergens.',
    'Customers must communicate any specific dietary or allergy requirements before placing an order.',
  ]],
  ['6. Privacy Policy', [
    'Personal information is collected to process orders, facilitate deliveries and provide customer support.',
    'Customer information will not be sold to third parties.',
    'Necessary information may be shared with authorised payment and delivery partners.',
    'Promotional communications will be sent with appropriate customer consent.',
  ]],
  ['7. General Terms', [
    'Prices, offers and product availability are subject to change.',
    'Sugarplum Patisserie reserves the right to update these terms.',
    'Nothing in these terms limits customers’ applicable statutory consumer rights.',
  ]],
];

export default function Terms() {
  return (
    <article className="min-h-screen pt-24 pb-16 px-4 max-w-2xl mx-auto space-y-6 text-dark-900 dark:text-cream-100">
      <h1 className="font-playfair text-3xl">Terms &amp; Conditions</h1>
      <p>By placing an order with Sugarplum Patisserie, you agree to the following terms and conditions.</p>
      {sections.map(([title, points]) => (
        <section key={title}>
          <h2 className="font-playfair text-xl mb-2">{title}</h2>
          <ul className="list-disc pl-5 space-y-1">
            {points.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </section>
      ))}
      <p>For any queries or concerns, please <Link to="/contact" className="underline">contact our customer support team</Link>.</p>
    </article>
  );
}
