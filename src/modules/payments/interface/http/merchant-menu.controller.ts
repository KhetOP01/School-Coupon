import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Put,
  UnauthorizedException,
} from '@nestjs/common';
import { verifyMobileToken } from '../../../../shared/mobile-auth';
import { PostgresDatabase } from '../../../../shared/postgres-database';

export interface MerchantMenuOptionSectionPayload {
  title: string;
  options: string[];
  required?: boolean;
}

export interface MerchantMenuItemPayload {
  id: string;
  name: string;
  options: string[];
  allowCustomOption?: boolean;
  imageUri?: string;
  basePrice?: number;
  sizeOptions?: string[];
  optionSections?: MerchantMenuOptionSectionPayload[];
}

interface MerchantMenusRow {
  menus_json: MerchantMenuItemPayload[];
}

function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

@Controller('merchant/menus')
export class MerchantMenuController {
  constructor(
    @Inject(PostgresDatabase)
    private readonly db: PostgresDatabase,
  ) {}

  private authenticateMerchant(authHeader: string | undefined): number {
    const token = extractBearerToken(authHeader);
    const payload = token ? verifyMobileToken(token) : null;
    const merchantId = payload && payload.role === 'merchant' ? Number(payload.sub) : NaN;
    if (!Number.isInteger(merchantId) || merchantId <= 0) {
      throw new UnauthorizedException({
        code: 'AUTHENTICATION_REQUIRED',
        message: 'กรุณาเข้าสู่ระบบร้านค้าใหม่อีกครั้ง',
      });
    }
    return merchantId;
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async getMenus(@Headers('authorization') authHeader: string | undefined) {
    const merchantId = this.authenticateMerchant(authHeader);
    const res = await this.db.pool.query<MerchantMenusRow>(
      `SELECT menus_json
       FROM merchant_menus
       WHERE merchant_id = $1`,
      [merchantId],
    );
    const menus = res.rows[0]?.menus_json;
    return {
      menus: Array.isArray(menus) ? menus : [],
    };
  }

  @Put()
  @HttpCode(HttpStatus.OK)
  async saveMenus(
    @Headers('authorization') authHeader: string | undefined,
    @Body() body: { menus?: unknown },
  ) {
    const merchantId = this.authenticateMerchant(authHeader);
    if (!Array.isArray(body?.menus)) {
      throw new BadRequestException({
        code: 'INVALID_MENUS',
        message: 'ข้อมูลเมนูไม่ถูกต้อง',
      });
    }

    const sanitized: MerchantMenuItemPayload[] = body.menus
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map((item) => {
        const id = typeof item.id === 'string' ? item.id.trim() : '';
        const name = typeof item.name === 'string' ? item.name.trim() : '';
        const options = Array.isArray(item.options)
          ? item.options.filter((o): o is string => typeof o === 'string')
          : [];
        const basePrice =
          typeof item.basePrice === 'number' && Number.isFinite(item.basePrice) && item.basePrice > 0
            ? item.basePrice
            : undefined;
        const imageUri =
          typeof item.imageUri === 'string' && item.imageUri.trim() ? item.imageUri.trim() : undefined;
        const sizeOptions = Array.isArray(item.sizeOptions)
          ? item.sizeOptions.filter((o): o is string => typeof o === 'string')
          : undefined;
        const optionSections = Array.isArray(item.optionSections)
          ? item.optionSections
              .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
              .map((s) => ({
                title: typeof s.title === 'string' ? s.title : 'ตัวเลือก',
                options: Array.isArray(s.options)
                  ? s.options.filter((o): o is string => typeof o === 'string')
                  : [],
                ...(typeof s.required === 'boolean' ? { required: s.required } : {}),
              }))
          : undefined;

        return {
          id,
          name,
          options,
          ...(typeof item.allowCustomOption === 'boolean'
            ? { allowCustomOption: item.allowCustomOption }
            : {}),
          ...(imageUri ? { imageUri } : {}),
          ...(basePrice !== undefined ? { basePrice } : {}),
          ...(sizeOptions ? { sizeOptions } : {}),
          ...(optionSections ? { optionSections } : {}),
        };
      })
      .filter((item) => item.id.length > 0 && item.name.length > 0);

    await this.db.pool.query(
      `INSERT INTO merchant_menus (merchant_id, menus_json, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (merchant_id)
       DO UPDATE SET menus_json = EXCLUDED.menus_json, updated_at = NOW()`,
      [merchantId, JSON.stringify(sanitized)],
    );

    return {
      menus: sanitized,
    };
  }
}
