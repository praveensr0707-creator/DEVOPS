from flask import Blueprint, request, jsonify

cost_bp = Blueprint('cost', __name__)

VEHICLE_PRESETS = [
    {'model': 'Tata Nexon EV Max', 'capacity_kwh': 40.5, 'range_km': 312, 'efficiency_wh_km': 130},
    {'model': 'Tata Punch EV', 'capacity_kwh': 35.0, 'range_km': 270, 'efficiency_wh_km': 130},
    {'model': 'MG ZS EV 2024', 'capacity_kwh': 50.3, 'range_km': 340, 'efficiency_wh_km': 148},
    {'model': 'Mahindra XUV400 EL Pro', 'capacity_kwh': 39.4, 'range_km': 295, 'efficiency_wh_km': 134},
    {'model': 'Hyundai Ioniq 5', 'capacity_kwh': 72.6, 'range_km': 480, 'efficiency_wh_km': 151},
    {'model': 'BYD Atto 3', 'capacity_kwh': 60.48, 'range_km': 420, 'efficiency_wh_km': 144},
    {'model': 'Tesla Model 3 RWD', 'capacity_kwh': 60.0, 'range_km': 438, 'efficiency_wh_km': 137}
]

# Power-tier pricing multipliers (real-world: faster DC chargers cost more ₹/kWh)
# Base tariff entered by the user is assumed for a standard 50 kW charger.
# Tiers reflect how Indian public charging networks price their sessions.
def get_power_tier(power_kw):
    """
    Returns (multiplier, tier_label) based on charger speed.
    A 7.4 kW home AC charger is cheapest; 150 kW highway hypercharger is premium.
    """
    if power_kw <= 7.4:
        return 0.75, "Home AC (Lowest Rate)"     # AC slow — cheapest, no service fee
    elif power_kw <= 22:
        return 0.90, "AC Destination (Low Rate)"  # AC destination charger
    elif power_kw <= 30:
        return 1.00, "Fast DC (Standard Rate)"    # 30 kW fast DC — baseline
    elif power_kw <= 60:
        return 1.15, "Superfast DC (+15% Premium)" # 50-60 kW
    elif power_kw <= 120:
        return 1.30, "Ultra-Fast DC (+30% Premium)" # 90-120 kW
    else:
        return 1.50, "Hypercharger (+50% Premium)"  # 150+ kW highway

@cost_bp.route('/presets', methods=['GET'])
def get_presets():
    return jsonify({'presets': VEHICLE_PRESETS}), 200

@cost_bp.route('/estimate', methods=['POST'])
def calculate_cost():
    data = request.get_json() or {}
    
    try:
        battery_capacity = float(data.get('battery_capacity_kwh', 40.0))
        current_pct = float(data.get('current_pct', 20.0))
        target_pct = float(data.get('target_pct', 80.0))
        tariff_per_kwh = float(data.get('tariff_per_kwh', 18.0))
        charger_power_kw = float(data.get('charger_power_kw', 50.0))
        efficiency_pct = float(data.get('efficiency_pct', 90.0))  # 90% default = 10% loss
    except (ValueError, TypeError):
        return jsonify({'error': 'Invalid numerical inputs'}), 400

    # Validations
    if battery_capacity <= 0 or battery_capacity > 250:
        return jsonify({'error': 'Battery capacity must be between 1 and 250 kWh'}), 400

    if not (0 <= current_pct < 100):
        return jsonify({'error': 'Current battery percentage must be between 0% and 99%'}), 400

    if not (current_pct < target_pct <= 100):
        return jsonify({'error': 'Target percentage must be strictly greater than current percentage and up to 100%'}), 400

    if tariff_per_kwh < 0 or tariff_per_kwh > 100:
        return jsonify({'error': 'Tariff must be between 0 and 100 per kWh'}), 400

    if charger_power_kw <= 0:
        return jsonify({'error': 'Charger power must be greater than 0 kW'}), 400

    delta_pct = target_pct - current_pct
    net_energy_needed_kwh = round((delta_pct / 100.0) * battery_capacity, 2)

    # Efficiency calculation (energy drawn from grid to account for thermal & AC/DC conversion loss)
    efficiency_factor = max(0.5, min(1.0, efficiency_pct / 100.0))
    grid_energy_drawn_kwh = round(net_energy_needed_kwh / efficiency_factor, 2)
    energy_loss_kwh = round(grid_energy_drawn_kwh - net_energy_needed_kwh, 2)

    # Apply power-tier multiplier to the user's base tariff
    # e.g. if user enters ₹18/kWh for a 30 kW (baseline) charger,
    # then a 150 kW hypercharger costs ₹18 × 1.5 = ₹27/kWh
    tier_multiplier, tier_label = get_power_tier(charger_power_kw)
    effective_tariff = round(tariff_per_kwh * tier_multiplier, 2)

    total_cost = round(grid_energy_drawn_kwh * effective_tariff, 2)

    # Duration calculation (hours = energy / power)
    # Fast charging curve typically slows down above 80% SOC
    base_hours = net_energy_needed_kwh / charger_power_kw
    if target_pct > 80:
        # Tapering penalty for CV (constant voltage) phase
        taper_factor = 1.2
        duration_hours = base_hours * taper_factor
    else:
        duration_hours = base_hours

    duration_minutes = int(round(duration_hours * 60))
    hours_part = duration_minutes // 60
    minutes_part = duration_minutes % 60

    # Fuel comparison: Average petrol car uses ~7 Litres per 100 km (~Rs 102/Litre)
    # EV consumes ~14 kWh per 100 km
    estimated_km_added = round((net_energy_needed_kwh / 14.0) * 100, 1)
    equivalent_petrol_litres = round((estimated_km_added / 100.0) * 7.0, 2)
    equivalent_petrol_cost = round(equivalent_petrol_litres * 102.0, 2)
    estimated_savings = max(0.0, round(equivalent_petrol_cost - total_cost, 2))

    return jsonify({
        'inputs': {
            'battery_capacity_kwh': battery_capacity,
            'current_pct': current_pct,
            'target_pct': target_pct,
            'tariff_per_kwh': tariff_per_kwh,
            'charger_power_kw': charger_power_kw,
            'efficiency_pct': efficiency_pct
        },
        'results': {
            'net_energy_needed_kwh': net_energy_needed_kwh,
            'grid_energy_drawn_kwh': grid_energy_drawn_kwh,
            'energy_loss_kwh': energy_loss_kwh,
            'effective_tariff_per_kwh': effective_tariff,
            'tier_label': tier_label,
            'tier_multiplier': tier_multiplier,
            'total_cost': total_cost,
            'estimated_duration_min': duration_minutes,
            'formatted_duration': f'{hours_part}h {minutes_part}m' if hours_part > 0 else f'{minutes_part}m',
            'estimated_km_added': estimated_km_added,
            'fuel_comparison': {
                'equivalent_petrol_cost': equivalent_petrol_cost,
                'estimated_savings': estimated_savings,
                'savings_pct': round((estimated_savings / max(1.0, equivalent_petrol_cost)) * 100, 1)
            }
        }
    }), 200
