interface Operator {
  name: string;
  address: string;
  email: string;
}

// The address stays out of Git, so data/operator.json only exists on the computer that uploads the website
const files = import.meta.glob<Operator>('../../data/operator.json', { eager: true, import: 'default' });
const [found] = Object.values(files);
if (!found && !process.env.CI) throw new Error('data/operator.json is missing, the privacy page needs it.');

export const operator: Operator | undefined = found;
