import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { closeMonth, createSale, deleteSale, listMonthClosures, listSales, updateSale } from "./db";
import { z } from "zod";

const paymentMethod = z.enum(["pix", "debit", "credit", "cash"]);
const saleStatus = z.enum(["pending", "confirmed"]);

const saleFields = z.object({
  saleDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  amountCents: z.number().int().positive("O valor deve ser maior que zero"),
  customerName: z.string().trim().min(1, "Informe o nome do cliente").max(160),
  notes: z.string().trim().max(500).optional(),
  paymentMethod,
  status: saleStatus,
});

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  sales: router({
    list: protectedProcedure.input(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/).optional() }).optional()).query(({ input }) =>
      listSales(input?.month)
    ),
    create: protectedProcedure.input(saleFields).mutation(({ input }) => createSale(input)),
    update: protectedProcedure.input(saleFields.extend({ id: z.number().int().positive() })).mutation(({ input }) => {
      const { id, ...data } = input;
      return updateSale(id, data);
    }),
    setStatus: protectedProcedure.input(z.object({ id: z.number().int().positive(), status: saleStatus })).mutation(({ input }) =>
      updateSale(input.id, { status: input.status })
    ),
    remove: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => deleteSale(input.id)),
  }),
  closures: router({
    list: protectedProcedure.query(() => listMonthClosures()),
    close: protectedProcedure.input(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) })).mutation(({ input }) => closeMonth(input.month)),
  }),
});

export type AppRouter = typeof appRouter;
