export type ButtonVariant = 'primary' | 'secondary';

export const buttonClassName = (variant: ButtonVariant = 'primary'): string => {
  return variant === 'primary' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900';
};
