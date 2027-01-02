"""
Independent Banker-Grade Python Decimal Financial Oracle.

Recomputes every benchmark scenario in tests/fixtures/benchmarks.json using
arbitrary-precision decimal.Decimal arithmetic to guarantee our reference
expectations are free of floating-point drift before comparing against the
production JavaScript engine.
"""

from __future__ import annotations

import json
import math
import unittest
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

FIXTURES_PATH = Path(__file__).resolve().parent / "fixtures" / "benchmarks.json"


def D(val: object) -> Decimal:
    return Decimal(str(val))


def round_half_up_int(val: Decimal) -> int:
    return int(val.quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def oracle_roas(inp: dict) -> dict:
    p = D(inp["sellingPrice"])
    r = D(inp.get("returnRatePct", 0)) / D(100)
    if p <= 0 or r < 0 or r >= 1:
        return {"valid": False, "warnings": ["INVALID_INPUT"]}

    adv = bool(inp.get("advancedEnabled", False))
    restock = D(inp.get("restockableReturnPct", 50)) / D(100) if adv else D(1)
    ret_ship = D(inp.get("returnShippingCost", 0)) if adv else D(0)
    non_ref_pay = bool(inp.get("paymentFeeNonRefundable", True)) if adv else False

    net_rev = p * (D(1) - r)
    eff_cogs = D(inp.get("landedUnitCost", 0)) * (D(1) - r * restock)
    out_ship = D(inp.get("shippingFulfillmentCost", 0))
    ret_handling = r * ret_ship
    ch_fee = net_rev * (D(inp.get("channelFeePct", 0)) / D(100))
    aff_fee = net_rev * (D(inp.get("affiliateCommissionPct", 0)) / D(100))
    gross_pay_fee = p * (D(inp.get("paymentFeePct", 0)) / D(100)) + D(inp.get("paymentFixedFee", 0))
    pay_fee = gross_pay_fee if non_ref_pay else gross_pay_fee * (D(1) - r)
    other = D(inp.get("otherVariableCost", 0))

    total_var = eff_cogs + out_ship + ret_handling + ch_fee + aff_fee + pay_fee + other
    cm = net_rev - total_var
    profitable = cm > 0
    be_cpa = cm if profitable else None
    be_roas = (p / cm) if profitable else None

    ad_spend = None
    if inp.get("adInputMode", "roas") == "roas" and inp.get("currentRoas"):
        ad_spend = p / D(inp["currentRoas"])
    elif inp.get("adInputMode") == "cpa" and inp.get("currentCpa") is not None:
        ad_spend = D(inp["currentCpa"])

    net_profit = (cm - ad_spend) if ad_spend is not None else None
    net_margin_net = (net_profit / net_rev * D(100)) if (net_profit is not None and net_rev > 0) else None
    warnings = []
    if not profitable:
        warnings.append("UNPROFITABLE_BEFORE_ADS")
    return {
        "valid": True,
        "netRevenue": float(net_rev),
        "totalVariableCost": float(total_var),
        "contributionMargin": float(cm),
        "breakEvenCpa": float(be_cpa) if be_cpa is not None else None,
        "breakEvenRoas": float(be_roas) if be_roas is not None else None,
        "netProfitPerOrder": float(net_profit) if net_profit is not None else None,
        "netMarginPctOfNet": float(net_margin_net) if net_margin_net is not None else None,
        "isProfitableBeforeAds": profitable,
        "warnings": warnings,
    }


def oracle_landed(inp: dict) -> dict:
    qty = D(inp.get("orderQuantity", 0))
    defect = D(inp.get("defectShrinkagePct", 0))
    duty_rate = D(inp.get("customsDutyRatePct", 0))
    use_fx = bool(inp.get("useSupplierFx", False))
    fx = D(inp.get("exchangeRate", 1)) if use_fx else D(1)
    if qty < 1 or defect < 0 or defect >= 100 or duty_rate < 0 or duty_rate > 300 or (use_fx and fx <= 0):
        return {"valid": False, "warnings": ["INVALID_INPUT"]}

    factory_unit = D(inp.get("factoryUnitCost", 0)) / fx
    factory_sub = (qty * D(inp.get("factoryUnitCost", 0))) / fx
    origin = D(inp.get("originInspectionFees", 0)) / fx
    freight = D(inp.get("internationalFreight", 0))
    insurance = D(inp.get("cargoInsurance", 0))

    fob = factory_sub + origin
    cif = fob + freight + insurance
    eff_base = "CIF" if (inp.get("advancedEnabled") and inp.get("dutyBase") == "CIF") else "FOB"
    base_val = cif if eff_base == "CIF" else fob
    duty = base_val * (D(inp.get("customsDutyRatePct", 0)) / D(100))

    brokerage = D(inp.get("customsBrokeragePortFees", 0))
    receiving = D(inp.get("domestic3plReceivingFees", 0))
    total = factory_sub + origin + freight + insurance + duty + brokerage + receiving

    sellable = qty * (D(1) - defect / D(100))
    raw_per = total / qty
    landed_per = total / sellable
    defect_impact = landed_per - raw_per
    multiplier = (landed_per / factory_unit) if factory_unit > 0 else None

    target = D(inp.get("targetSellingPrice", 0))
    gross_margin_pct = ((target - landed_per) / target * D(100)) if target > 0 else None
    warnings = []
    if target > 0 and target <= landed_per:
        warnings.append("TARGET_PRICE_BELOW_COST")
    if duty_rate >= 50:
        warnings.append("HIGH_TARIFF_EXPOSURE")

    return {
        "valid": True,
        "effectiveDutyBase": eff_base,
        "customsValuationBase": float(base_val),
        "customsDutyTotal": float(duty),
        "totalShipmentCost": float(total),
        "sellableUnits": float(sellable),
        "landedCostPerSellableUnit": float(landed_per),
        "defectCostImpactPerUnit": float(defect_impact),
        "landedCostMultiplier": float(multiplier) if multiplier is not None else None,
        "grossMarginPreviewPct": float(gross_margin_pct) if gross_margin_pct is not None else None,
        "warnings": warnings,
    }


def oracle_cashflow(inp: dict) -> dict:
    sales_m1 = D(inp.get("monthlyUnitSales", 0))
    if sales_m1 < 1:
        return {"valid": False, "warnings": ["INVALID_INPUT"]}

    d = D(inp.get("supplierDepositPct", 0)) / D(100)
    lead_days = D(inp.get("leadTimeDays", 0))
    dio = D(inp.get("inventoryHoldingDays", 0))
    dso = D(inp.get("payoutDelayDays", 0))
    credit_days = D(inp.get("supplierCreditDays", 0))
    net_terms = inp.get("supplierBalanceTiming") == "net_terms"

    eff_dpo = ((D(1) - d) * credit_days - d * lead_days) if net_terms else (-d * lead_days)
    ccc = dio + dso - eff_dpo

    daily = sales_m1 / D(30)
    safety = math.ceil(float(daily * D(inp.get("safetyStockDays", 0))))
    rop = math.ceil(float(daily * lead_days)) + safety

    lead_months = round_half_up_int(lead_days / D(30))
    credit_months = round_half_up_int(credit_days / D(30)) if net_terms else 0
    horizon = 12 + lead_months + 2

    growth = D(1) + D(inp.get("monthlyGrowthRatePct", 0)) / D(100)
    units_sold = [0] * (horizon + 1)
    units_sold[0] = int(sales_m1)
    for k in range(1, horizon + 1):
        units_sold[k] = max(0, round_half_up_int(sales_m1 * (growth ** (k - 1))))

    inv = round_half_up_int((sales_m1 / D(30)) * dio)
    arrivals = [0] * (horizon + 1)
    for k in range(1, horizon + 1):
        target_end = round_half_up_int((D(units_sold[k]) / D(30)) * dio)
        needed = max(0, units_sold[k] + target_end - inv)
        arrivals[k] = needed
        inv = inv + needed - units_sold[k]

    landed = D(inp["landedUnitCost"])
    inv_outflows = [D(0)] * 13
    for arr_m in range(1, 12 + lead_months + 1):
        qty = arrivals[arr_m]
        if qty <= 0:
            continue
        po_cost = D(qty) * landed
        po_m = arr_m - lead_months
        bal_m = arr_m + credit_months
        if 1 <= po_m <= 12:
            inv_outflows[po_m] += po_cost * d
        if 1 <= bal_m <= 12:
            inv_outflows[bal_m] += po_cost * (D(1) - d)

    unit_contrib = D(inp["sellingPrice"]) - D(inp["variableSellingCostPerUnit"])
    dso_lag = int(dso // D(30))
    dso_frac = (dso % D(30)) / D(30)
    inflows = [D(0)] * 13
    for sm in range(-dso_lag, 13):
        sold_q = int(sales_m1) if sm <= 0 else units_sold[sm]
        proceeds = D(sold_q) * unit_contrib
        m1 = sm + dso_lag
        m2 = m1 + 1
        if 1 <= m1 <= 12:
            inflows[m1] += proceeds * (D(1) - dso_frac)
        if 1 <= m2 <= 12:
            inflows[m2] += proceeds * dso_frac

    cash = D(inp["startingCash"])
    lowest = cash
    overhead = D(inp["monthlyFixedOverhead"])
    m1_net = D(0)
    for m in range(1, 13):
        net = inflows[m] - inv_outflows[m] - overhead
        if m == 1:
            m1_net = net
        cash += net
        if cash < lowest:
            lowest = cash

    crunch = lowest < 0
    warnings = []
    if ccc < 0:
        warnings.append("FAVORABLE_NEGATIVE_CCC")
    if crunch:
        warnings.append("CASH_CRUNCH")
    return {
        "valid": True,
        "effectiveDpoDays": float(eff_dpo),
        "cccDays": float(ccc),
        "safetyStockUnits": safety,
        "reorderPointUnits": rop,
        "cashCrunchDetected": crunch,
        "month1NetCashFlow": float(m1_net),
        "endingCashMonth12": float(cash),
        "warnings": warnings,
    }


def oracle_promo(inp: dict) -> dict:
    reg = D(inp.get("regularPrice", 0))
    promo_type = inp.get("promoType", "percent_off")
    if reg <= 0 or (promo_type == "percent_off" and D(inp.get("proposedDiscountPct", 0)) >= 100):
        return {"valid": False, "warnings": ["INVALID_INPUT"]}

    f = D(inp.get("variableFeePct", 0)) / D(100)
    cogs = D(inp.get("landedUnitCost", 0))
    ship = D(inp.get("shippingFulfillmentCost", 0))
    fixed_fee = D(inp.get("fixedTransactionFee", 0))
    cpa = D(inp.get("adCpaPerOrder", 0))
    fixed_costs = cogs + ship + fixed_fee + cpa

    base_fee = reg * f + fixed_fee
    base_margin = reg - (cogs + ship + base_fee + cpa)

    floor_mode = inp.get("minProfitFloorMode", "margin_pct")
    floor_val = D(inp.get("minProfitFloorValue", 0))
    if floor_mode == "margin_pct":
        min_safe = fixed_costs / (D(1) - f - floor_val / D(100))
    else:
        min_safe = (fixed_costs + floor_val) / (D(1) - f)
    max_disc_pct = max(D(0), (reg - min_safe) / reg * D(100))

    if promo_type == "percent_off":
        units = 1
        order_price = reg * (D(1) - D(inp["proposedDiscountPct"]) / D(100))
        p_cogs = cogs
        p_ship = ship
    elif promo_type == "fixed_off":
        units = 1
        order_price = max(D(0), reg - D(inp["proposedFixedOff"]))
        p_cogs = cogs
        p_ship = ship
    else:
        units = int(inp["bundleBuyQty"])
        order_price = D(inp["bundleOfferPrice"])
        p_cogs = cogs * D(units)
        p_ship = ship + D(units - 1) * D(inp["bundleExtraShippingPerUnit"])

    p_fee = order_price * f + fixed_fee
    p_contrib = order_price - (p_cogs + p_ship + p_fee + cpa)
    p_unit = p_contrib / D(units)
    p_margin_pct = (p_contrib / order_price * D(100)) if order_price > 0 else D(0)

    is_loss = p_contrib <= 0
    breaches = (p_margin_pct < floor_val) if floor_mode == "margin_pct" else (p_unit < floor_val)
    danger = is_loss or breaches
    vol_lift = ((base_margin / p_unit - D(1)) * D(100)) if (base_margin > 0 and p_unit > 0) else None
    warnings = ["MARGIN_DANGER_ZONE"] if danger else []

    return {
        "valid": True,
        "baselineMargin": float(base_margin),
        "minSafePrice": float(min_safe),
        "maxSafeDiscountPct": float(max_disc_pct),
        "promoContributionPerOrder": float(p_contrib),
        "promoContributionPerUnit": float(p_unit),
        "promoMarginPct": float(p_margin_pct),
        "requiredVolumeLiftPct": float(vol_lift) if vol_lift is not None else None,
        "inDangerZone": danger,
        "isLossPerSale": is_loss,
        "warnings": warnings,
    }


class FinancialOracleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.fixtures = json.loads(FIXTURES_PATH.read_text(encoding="utf-8"))

    def assertScenarioMatches(self, actual: dict, expected: dict, label: str) -> None:
        for key, exp_val in expected.items():
            if key == "requiredWarningCode":
                self.assertIn(exp_val, actual["warnings"], f"{label}: missing warning {exp_val}")
            elif isinstance(exp_val, float):
                self.assertIsNotNone(actual[key], f"{label}: {key} was None")
                self.assertAlmostEqual(actual[key], exp_val, delta=0.015, msg=f"{label}: {key} mismatch")
            else:
                self.assertEqual(actual[key], exp_val, f"{label}: {key} mismatch")

    def test_roas_benchmarks(self) -> None:
        for case in self.fixtures["roasMargin"]:
            with self.subTest(case=case["name"]):
                self.assertScenarioMatches(oracle_roas(case["input"]), case["expected"], case["name"])

    def test_landed_cost_benchmarks(self) -> None:
        for case in self.fixtures["landedCost"]:
            with self.subTest(case=case["name"]):
                self.assertScenarioMatches(oracle_landed(case["input"]), case["expected"], case["name"])

    def test_cashflow_ccc_benchmarks(self) -> None:
        for case in self.fixtures["cashflowCcc"]:
            with self.subTest(case=case["name"]):
                self.assertScenarioMatches(oracle_cashflow(case["input"]), case["expected"], case["name"])

    def test_promo_discount_benchmarks(self) -> None:
        for case in self.fixtures["promoDiscount"]:
            with self.subTest(case=case["name"]):
                self.assertScenarioMatches(oracle_promo(case["input"]), case["expected"], case["name"])


if __name__ == "__main__":
    unittest.main()
