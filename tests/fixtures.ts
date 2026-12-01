/**
 * Test vectors. Every "official" payload is copied from a cited source.
 * Do not invent Bacen examples.
 */

/**
 * Official static QR example from the Banco Central do Brasil
 * "Manual de Padrões para Iniciação do Pix", section 2.6.3
 * (PDF retrieved 2026-11-30 from
 * https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Regulamento_Pix/II_ManualdePadroesparaIniciacaodoPix.pdf).
 *
 * Key (EVP): 123e4567-e12b-12d1-a456-426655440000
 * Merchant Name: Fulano de Tal
 * Merchant City: BRASILIA
 * Amount: not provided
 * txid: ***
 * CRC-16/CCITT-FALSE over the payload including "6304": 1D3D
 */
export const BACEN_STATIC_PAYLOAD =
  '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D';

/**
 * Official dynamic QR example from the same Bacen manual, section 2.7.2
 * (same PDF as above, current edition as of 2026-11-30).
 *
 * Point of Initiation Method: 12
 * Location URL (26-25): pix.example.com/8b3da2f39a4140d1a91abd93113bd441
 * Merchant Name: Fulano de Tal
 * Merchant City: BRASILIA
 * CRC: 64E4
 */
export const BACEN_DYNAMIC_PAYLOAD =
  '00020101021226700014br.gov.bcb.pix2548pix.example.com/8b3da2f39a4140d1a91abd93113bd4415204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***630464E4';

/**
 * Older official dynamic example (Manual edition that used example.com/pix/...
 * and CRC FF24). Confirmed by Bacen maintainers in
 * https://github.com/bacen/pix-api/issues/79#issuecomment-709157837
 * and reproduced in the Stone OpenBank documentation citing
 * II.ManualdePadroesparaIniciacaodoPix-versao2.0.pdf.
 */
export const BACEN_DYNAMIC_PAYLOAD_V2_FF24 =
  '00020101021226740014br.gov.bcb.pix2552example.com/pix/8b3da2f3-9a41-40d1-a91a-bd93113bd4415204000053039865406123.455802BR5913Fulano de Tal6008BRASILIA62190515RP12345678-20196304FF24';

/**
 * Static payload published as a test fixture in thalesog/pix-utils
 * (tests/emvCodes.ts, STATIC_TEST_EMV). CRC 0DC6.
 * https://github.com/thalesog/pix-utils/blob/master/tests/emvCodes.ts
 */
export const PIX_UTILS_STATIC_PAYLOAD =
  '00020126510014br.gov.bcb.pix0115thalesog@me.com0210Pedido 123520400005303986540510.005802BR5914THALES OGLIARI6015SAO MIGUEL DO O62070503***63040DC6';

/**
 * Static payload without amount from the same pix-utils fixture file
 * (STATIC_TEST_NO_VALUE_EMV). CRC 62CA.
 */
export const PIX_UTILS_STATIC_NO_VALUE_PAYLOAD =
  '00020126510014br.gov.bcb.pix0115thalesog@me.com0210Pedido 1235204000053039865802BR5914THALES OGLIARI6015SAO MIGUEL DO O62070503***630462CA';

/**
 * Dynamic payload from the same pix-utils fixture file (DYNAMIC_TEST_EMV). CRC 42C5.
 */
export const PIX_UTILS_DYNAMIC_PAYLOAD =
  '00020126740014br.gov.bcb.pix2552payload.psp.com/3ec9d2f9-5f03-4e0e-820d-63a81e769e875204000053039865802BR5914THALES OGLIARI6015SAO MIGUEL DO O62070503***630442C5';

/**
 * Static payload published in joseviniciusnunes/qrcode-pix
 * (__tests__/QrCode.test.ts, "01 - Basic Payload").
 * Note: that library emits the GUI in uppercase (BR.GOV.BCB.PIX) and
 * uppercases the merchant name. CRC 102F.
 * https://github.com/joseviniciusnunes/qrcode-pix/blob/master/__tests__/QrCode.test.ts
 */
export const QRCODE_PIX_BASIC_PAYLOAD =
  '00020126380014BR.GOV.BCB.PIX0116test@mail.com.br5204000053039865802BR5913FULANO DE TAL6009SAO PAULO62070503***6304102F';

/** ISO check value for CRC-16/CCITT-FALSE. */
export const CRC_ISO_CHECK_INPUT = '123456789';
export const CRC_ISO_CHECK_VALUE = '29B1';
