export class PayPalFundingError extends Error {
 constructor(){super('Your payment method was declined. Choose a different card or payment method in PayPal.');this.code='INSTRUMENT_DECLINED';this.retryable=true;}
}
export function fundingError(response){return response?.details?.some(detail=>detail?.issue==='INSTRUMENT_DECLINED')?new PayPalFundingError():null;}
