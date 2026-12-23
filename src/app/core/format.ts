const oneDecimal = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 });

export const formatGrams = (value: number): string => oneDecimal.format(value);
export const formatPortions = (value: number): string => twoDecimals.format(value);
