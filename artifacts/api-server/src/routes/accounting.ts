import { Router, type IRouter } from "express";
import { ConnectorsClient } from "@replit/connectors-sdk";
import {
  GetAccountingConfigResponse,
  SendAccountingLeadBody,
  SendAccountingLeadResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const connectors = new ConnectorsClient();

function getConfiguredValue(key: string): string | null {
  const value = process.env[key]?.trim();
  return value || null;
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function encodeHeader(value: string): string {
  return `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

const taxRegimeLabels: Record<string, string> = {
  USN_6: "УСН 6%",
  USN_15: "УСН 15%",
  OSNO: "ОСНО",
  USN_VAT: "УСН + НДС",
};

router.get("/accounting-config", (_req, res) => {
  const maxUrl = getConfiguredValue("ACCOUNTING_PUBLIC_MAX_URL");
  const data = GetAccountingConfigResponse.parse({
    phone: getConfiguredValue("ACCOUNTING_PUBLIC_PHONE"),
    email: getConfiguredValue("ACCOUNTING_PUBLIC_EMAIL"),
    maxUrl: maxUrl && /^https:\/\/max\.ru\/.+/i.test(maxUrl) ? maxUrl : null,
    address: getConfiguredValue("ACCOUNTING_PUBLIC_ADDRESS"),
    officeHours: getConfiguredValue("ACCOUNTING_PUBLIC_OFFICE_HOURS"),
  });

  res.json(data);
});

router.post("/send-lead", async (req, res): Promise<void> => {
  const parsed = SendAccountingLeadBody.safeParse(req.body);
  if (!parsed.success || parsed.data.consent !== true) {
    res.status(400).json({ error: "Проверьте поля формы и подтвердите согласие." });
    return;
  }

  const input = parsed.data;
  if (input.website.trim()) {
    res.status(400).json({ error: "Проверьте форму и попробуйте ещё раз." });
    return;
  }

  const recipient = getConfiguredValue("ACCOUNTING_LEAD_EMAIL_TO");
  if (!recipient || !isEmail(recipient)) {
    req.log.warn("Accounting lead delivery is not configured");
    res.status(503).json({
      error: "Демо-заявки не отправлены: почта для приёма обращений не настроена.",
    });
    return;
  }

  try {
    const connections = await connectors.listConnections({
      connector_names: "google-mail",
      refresh_policy: "none",
    });
    if (connections.length !== 1) {
      req.log.error("Accounting lead delivery requires exactly one active Gmail connection");
      res.status(503).json({
        error: "Отправка обращений временно недоступна. Попробуйте позже.",
      });
      return;
    }

    const details = [
      `Тип обращения: ${input.kind === "calculator" ? "расчёт тарифа" : "экспресс-аудит 1С"}`,
      input.name?.trim() ? `Имя: ${input.name.trim()}` : null,
      `Контакт для связи: ${input.contact.trim()}`,
      input.message?.trim() ? `Сообщение: ${input.message.trim()}` : null,
      input.legalForm ? `Форма: ${input.legalForm}` : null,
      input.taxRegime
        ? `Налоговый режим: ${taxRegimeLabels[input.taxRegime]}`
        : null,
      input.employees !== undefined ? `Сотрудники: ${input.employees}` : null,
      input.monthlyDocuments !== undefined
        ? `Документы в месяц: ${input.monthlyDocuments}`
        : null,
      input.marketplaceSeller !== undefined
        ? `Селлер Wildberries/Ozon: ${input.marketplaceSeller ? "да" : "нет"}`
        : null,
      input.monthlyEstimateRub !== undefined
        ? `Демо-оценка обслуживания: ${input.monthlyEstimateRub.toLocaleString("ru-RU")} ₽/мес.`
        : null,
      "Согласие на обработку персональных данных: получено.",
    ].filter((line): line is string => line !== null);

    const rawMessage = [
      `To: ${recipient}`,
      `Subject: ${encodeHeader("Новая заявка — СибБухКонсалт 55")}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: 8bit",
      "",
      details.join("\n\n"),
    ].join("\r\n");

    const delivery = await connectors.proxy(
      "google-mail",
      "/gmail/v1/users/me/messages/send",
      {
        connectionId: connections[0].id,
        method: "POST",
        body: { raw: Buffer.from(rawMessage, "utf8").toString("base64url") },
      },
    );

    if (!delivery.ok) {
      req.log.error(
        { statusCode: delivery.status },
        "Gmail rejected accounting lead delivery",
      );
      res.status(503).json({
        error: "Не удалось отправить обращение. Попробуйте позже.",
      });
      return;
    }

    req.log.info("Accounting lead email delivered");
    res.json(
      SendAccountingLeadResponse.parse({
        message: "Обращение отправлено. Мы свяжемся с вами.",
      }),
    );
  } catch {
    req.log.error("Accounting lead email delivery failed");
    res.status(503).json({
      error: "Не удалось отправить обращение. Попробуйте позже.",
    });
  }
});

export default router;
