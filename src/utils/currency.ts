export const getCurrencySymbol = (currencyCode?: string) => {
  switch (currencyCode) {
    case "INR":
      return "₹";
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    case "JPY":
      return "¥";
    case "USD":
    default:
      return "$";
  }
};

export const formatAmount = (amount: number, currencyCode?: string): string => {
  const symbol = getCurrencySymbol(currencyCode);
  return `${symbol}${amount.toFixed(2)}`;
};
