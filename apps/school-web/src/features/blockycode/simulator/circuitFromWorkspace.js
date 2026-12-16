/**
 * Infer a Wokwi-style circuit from Blockly hardware blocks.
 * Components + pin nets appear automatically — no assembly UI.
 */

function field(block, name, fallback = null) {
  try {
    const v = block.getFieldValue?.(name);
    return v == null || v === '' ? fallback : String(v);
  } catch {
    return fallback;
  }
}

function pinOf(block, name = 'PIN') {
  const raw = field(block, name);
  if (!raw) return null;
  return raw.replace(/^~/u, '').toUpperCase();
}

function makeId(kind, key) {
  return `${kind}:${key}`;
}

/**
 * @returns {{ components: Array<{
 *   id: string,
 *   kind: string,
 *   label: string,
 *   pins: Record<string, string>,
 *   meta?: Record<string, string>
 * }> }}
 */
export function inferCircuit(workspace) {
  const byId = new Map();

  const add = (comp) => {
    if (!comp?.id) return;
    const prev = byId.get(comp.id);
    if (!prev) {
      byId.set(comp.id, comp);
      return;
    }
    byId.set(comp.id, {
      ...prev,
      ...comp,
      pins: { ...prev.pins, ...comp.pins },
      meta: { ...prev.meta, ...comp.meta },
    });
  };

  const ensureLed = (pin) => {
    if (!pin) return;
    add({
      id: makeId('led', pin),
      kind: 'led',
      label: `LED · D${pin}`,
      pins: { SIG: pin, GND: 'GND' },
    });
  };

  const ensureBuzzer = (pin) => {
    if (!pin) return;
    add({
      id: makeId('buzzer', pin),
      kind: 'buzzer',
      label: `Buzzer · D${pin}`,
      pins: { SIG: pin, GND: 'GND' },
    });
  };

  const ensureServo = (pin) => {
    if (!pin) return;
    add({
      id: makeId('servo', pin),
      kind: 'servo',
      label: `Servo · D${pin}`,
      pins: { SIG: pin, VCC: '5V', GND: 'GND' },
      meta: { port: `S${pin}` },
    });
  };

  if (!workspace?.getAllBlocks) {
    return { components: [] };
  }

  const blocks = workspace.getAllBlocks(false);

  for (const block of blocks) {
    const type = block.type;

    switch (type) {
      case 'arduino_setup_led':
      case 'arduino_set_led':
      case 'arduino_toggle_led':
      case 'arduino_set_digital':
      case 'arduino_act_led':
      case 'arduino_digital_write':
        ensureLed(pinOf(block));
        break;

      case 'arduino_setup_buzzer':
      case 'arduino_buzzer_state':
      case 'arduino_buzzer_tone':
      case 'arduino_tone':
      case 'arduino_no_tone':
        ensureBuzzer(pinOf(block));
        break;

      case 'arduino_setup_servo':
      case 'arduino_servo_move':
      case 'arduino_servo_increase':
      case 'arduino_servo_decrease':
      case 'arduino_servo':
        ensureServo(pinOf(block));
        break;

      case 'arduino_setup_lcd':
      case 'arduino_lcd_print_io':
      case 'arduino_lcd_print_at':
      case 'arduino_lcd_clear_io':
      case 'arduino_lcd_cursor':
      case 'arduino_lcd_print':
      case 'arduino_lcd_clear': {
        const mode = field(block, 'MODE', 'PARALLEL');
        if (mode === 'I2C') {
          add({
            id: 'lcd:i2c',
            kind: 'lcd',
            label: 'LCD 16×2 · I2C',
            pins: { SDA: 'SDA', SCL: 'SCL', VCC: '5V', GND: 'GND' },
            meta: { mode: 'I2C' },
          });
        } else {
          add({
            id: 'lcd:parallel',
            kind: 'lcd',
            label: 'LCD 16×2',
            pins: {
              RS: '12', E: '11', D4: '5', D5: '4', D6: '3', D7: '2',
              VCC: '5V', GND: 'GND',
            },
            meta: { mode: 'PARALLEL' },
          });
        }
        break;
      }

      case 'arduino_setup_oled':
      case 'arduino_oled_print_io':
      case 'arduino_oled_clear_io':
      case 'arduino_oled_show':
        add({
          id: 'oled:i2c',
          kind: 'oled',
          label: `OLED · ${field(block, 'ADDR', '0x3C')}`,
          pins: { SDA: 'SDA', SCL: 'SCL', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_ultrasonic':
      case 'arduino_read_ultrasonic':
      case 'arduino_sensor_ultrasonic': {
        const trig = pinOf(block, 'TRIG') || '7';
        const echo = pinOf(block, 'ECHO') || '8';
        add({
          id: makeId('ultrasonic', `${trig}-${echo}`),
          kind: 'ultrasonic',
          label: 'Ultrasonic HC-SR04',
          pins: { TRIG: trig, ECHO: echo, VCC: '5V', GND: 'GND' },
        });
        break;
      }

      case 'arduino_setup_ir':
      case 'arduino_read_ir':
      case 'arduino_sensor_ir':
        add({
          id: makeId('ir', pinOf(block) || '2'),
          kind: 'ir',
          label: `IR sensor · D${pinOf(block) || '2'}`,
          pins: { SIG: pinOf(block) || '2', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_ldr':
      case 'arduino_read_ldr':
      case 'arduino_sensor_ldr':
        add({
          id: makeId('ldr', pinOf(block) || 'A0'),
          kind: 'ldr',
          label: `LDR · ${pinOf(block) || 'A0'}`,
          pins: { SIG: pinOf(block) || 'A0', GND: 'GND' },
        });
        break;

      case 'arduino_setup_dht11':
      case 'arduino_read_dht_temp':
      case 'arduino_read_dht_humidity':
      case 'arduino_sensor_temp':
        add({
          id: makeId('dht', pinOf(block) || '2'),
          kind: 'dht',
          label: `DHT11 · D${pinOf(block) || '2'}`,
          pins: { SIG: pinOf(block) || '2', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_pir':
      case 'arduino_read_pir':
      case 'arduino_sensor_pir':
        add({
          id: makeId('pir', pinOf(block) || '2'),
          kind: 'pir',
          label: `PIR · D${pinOf(block) || '2'}`,
          pins: { SIG: pinOf(block) || '2', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_touch':
      case 'arduino_read_touch':
        add({
          id: makeId('touch', pinOf(block) || '4'),
          kind: 'touch',
          label: `Touch · D${pinOf(block) || '4'}`,
          pins: { SIG: pinOf(block) || '4', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_sound':
      case 'arduino_read_sound':
      case 'arduino_sensor_sound':
        add({
          id: makeId('sound', pinOf(block) || 'A0'),
          kind: 'sound',
          label: `Sound · ${pinOf(block) || 'A0'}`,
          pins: { SIG: pinOf(block) || 'A0', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_soil':
      case 'arduino_read_soil':
      case 'arduino_sensor_soil':
        add({
          id: makeId('soil', pinOf(block) || 'A0'),
          kind: 'soil',
          label: `Soil · ${pinOf(block) || 'A0'}`,
          pins: { SIG: pinOf(block) || 'A0', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_mq2':
      case 'arduino_read_mq2':
        add({
          id: makeId('mq2', pinOf(block) || 'A0'),
          kind: 'mq2',
          label: `MQ-2 · ${pinOf(block) || 'A0'}`,
          pins: { SIG: pinOf(block) || 'A0', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_flame':
      case 'arduino_read_flame':
        add({
          id: makeId('flame', pinOf(block) || 'A0'),
          kind: 'flame',
          label: `Flame · ${pinOf(block) || 'A0'}`,
          pins: { SIG: pinOf(block) || 'A0', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_rain':
      case 'arduino_read_rain':
        add({
          id: makeId('rain', pinOf(block) || 'A0'),
          kind: 'rain',
          label: `Rain · ${pinOf(block) || 'A0'}`,
          pins: { SIG: pinOf(block) || 'A0', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_l293d':
      case 'arduino_l293d_dir':
      case 'arduino_l293d_speed':
      case 'arduino_l293d_stop':
        add({
          id: 'motor:m1',
          kind: 'motor',
          label: 'DC Motor · M1',
          pins: { IN1: '5', IN2: '6', EN: '9', VCC: '5V', GND: 'GND' },
          meta: { port: 'M1' },
        });
        break;

      case 'arduino_setup_l298n_a':
      case 'arduino_setup_l298n_b':
      case 'arduino_l298n_dir':
      case 'arduino_l298n_speed':
      case 'arduino_l298n_stop': {
        const motor = field(block, 'MOTOR', 'A') === 'B' ? 'M2' : 'M1';
        add({
          id: makeId('motor', motor),
          kind: 'motor',
          label: `DC Motor · ${motor}`,
          pins: motor === 'M2'
            ? { IN1: '7', IN2: '8', EN: '10', VCC: '5V', GND: 'GND' }
            : { IN1: '5', IN2: '6', EN: '9', VCC: '5V', GND: 'GND' },
          meta: { port: motor },
        });
        break;
      }

      case 'arduino_setup_matrix':
      case 'arduino_matrix_clear':
      case 'arduino_matrix_set_led':
      case 'arduino_matrix_pattern':
      case 'arduino_matrix_char':
        add({
          id: 'matrix:8x8',
          kind: 'matrix',
          label: 'LED Matrix',
          pins: { DIN: '11', CS: '10', CLK: '13', VCC: '5V', GND: 'GND' },
        });
        break;

      case 'arduino_setup_7seg':
      case 'arduino_7seg_digit':
      case 'arduino_4digit_number':
        add({
          id: 'sevenseg:1',
          kind: 'sevenseg',
          label: '7-segment',
          pins: { DIN: '8', CLK: '7', VCC: '5V', GND: 'GND' },
        });
        break;

      default:
        break;
    }
  }

  return { components: [...byId.values()] };
}
