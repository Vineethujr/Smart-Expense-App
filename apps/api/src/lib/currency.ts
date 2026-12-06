import { prisma } from "./prisma";
import { convertAmount, SUPPORTED_CURRENCIES, USD_RATES } from "./fx";

export { convertAmount, SUPPORTED_CURRENCIES, USD_RATES };

export async function convertToBase(
  userId: string,
  amount: number,
  currency: string
): Promise<{ amountBase: number; baseCurrency: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true },
  });
  const baseCurrency = (user?.currency || "INR").toUpperCase();
  return {
    amountBase: convertAmount(amount, currency, baseCurrency),
    baseCurrency,
  };
}
