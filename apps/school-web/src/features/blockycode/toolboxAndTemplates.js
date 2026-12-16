/* Toolbox XML, starter programs, and game templates — ported verbatim from
   standalone-html/index.html. Kept as plain XML strings (Blockly.inject accepts
   a toolbox XML string directly) rather than re-authored as JSON toolbox defs,
   to minimize risk of transcription drift from the already-tested build. */

/* Games & Animations — Scratch 3.0 categories + Pen extension only. */
export const GAMES_TOOLBOX_XML = `<xml>
  <category name="Motion" colour="#4C97FF">
    <block type="motion_move_steps"><value name="STEPS"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="motion_turn_right"><value name="DEGREES"><shadow type="math_number"><field name="NUM">15</field></shadow></value></block>
    <block type="motion_turn_left"><value name="DEGREES"><shadow type="math_number"><field name="NUM">15</field></shadow></value></block>
    <block type="motion_goto"></block>
    <block type="motion_goto_xy">
      <value name="X"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="Y"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="motion_glide_to"><value name="SECS"><shadow type="math_number"><field name="NUM">1</field></shadow></value></block>
    <block type="motion_glide_secs_to_xy">
      <value name="SECS"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
      <value name="X"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="Y"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="motion_point_in_direction"><value name="DIR"><shadow type="math_number"><field name="NUM">90</field></shadow></value></block>
    <block type="motion_point_towards"></block>
    <block type="motion_change_x"><value name="DX"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="motion_set_x"><value name="X"><shadow type="math_number"><field name="NUM">0</field></shadow></value></block>
    <block type="motion_change_y"><value name="DY"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="motion_set_y"><value name="Y"><shadow type="math_number"><field name="NUM">0</field></shadow></value></block>
    <block type="motion_bounce_if_on_edge"></block>
    <block type="motion_set_rotation_style"></block>
    <block type="motion_get_x"></block>
    <block type="motion_get_y"></block>
    <block type="motion_get_direction"></block>
  </category>

  <category name="Looks" colour="#9966FF">
    <block type="looks_say_for_seconds">
      <value name="MESSAGE"><shadow type="text"><field name="TEXT">Hello!</field></shadow></value>
      <value name="SECS"><shadow type="math_number"><field name="NUM">2</field></shadow></value>
    </block>
    <block type="looks_say"><value name="MESSAGE"><shadow type="text"><field name="TEXT">Hello!</field></shadow></value></block>
    <block type="looks_think_for_seconds">
      <value name="MESSAGE"><shadow type="text"><field name="TEXT">Hmm...</field></shadow></value>
      <value name="SECS"><shadow type="math_number"><field name="NUM">2</field></shadow></value>
    </block>
    <block type="looks_think"><value name="MESSAGE"><shadow type="text"><field name="TEXT">Hmm...</field></shadow></value></block>
    <block type="looks_switch_costume"></block>
    <block type="looks_next_costume"></block>
    <block type="looks_switch_backdrop"></block>
    <block type="looks_switch_backdrop_and_wait"></block>
    <block type="looks_next_backdrop"></block>
    <block type="looks_change_size"><value name="DELTA"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="looks_set_size"><value name="SIZE"><shadow type="math_number"><field name="NUM">100</field></shadow></value></block>
    <block type="looks_change_effect"><value name="CHANGE"><shadow type="math_number"><field name="NUM">25</field></shadow></value></block>
    <block type="looks_set_effect"><value name="VALUE"><shadow type="math_number"><field name="NUM">0</field></shadow></value></block>
    <block type="looks_clear_graphic_effects"></block>
    <block type="looks_show"></block>
    <block type="looks_hide"></block>
    <block type="looks_goto_front_back"></block>
    <block type="looks_go_forward_backward_layers"><value name="NUM"><shadow type="math_number"><field name="NUM">1</field></shadow></value></block>
    <block type="looks_costume_number_name"></block>
    <block type="looks_backdrop_number_name"></block>
    <block type="looks_size"></block>
  </category>

  <category name="Sound" colour="#CF63CF">
    <block type="sound_play_until_done"></block>
    <block type="sound_start"></block>
    <block type="sound_stop_all"></block>
    <block type="sound_change_effect"><value name="CHANGE"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="sound_set_effect"><value name="VALUE"><shadow type="math_number"><field name="NUM">100</field></shadow></value></block>
    <block type="sound_clear_effects"></block>
    <block type="sound_change_volume"><value name="DELTA"><shadow type="math_number"><field name="NUM">-10</field></shadow></value></block>
    <block type="sound_set_volume"><value name="VOL"><shadow type="math_number"><field name="NUM">100</field></shadow></value></block>
    <block type="sound_get_volume"></block>
  </category>

  <category name="Events" colour="#FFBF00">
    <block type="event_when_flag_clicked"></block>
    <block type="event_when_key_pressed"></block>
    <block type="event_when_this_sprite_clicked"></block>
    <block type="event_when_backdrop_switches"></block>
    <block type="event_when_greater_than"><value name="VALUE"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="event_when_i_receive"></block>
    <block type="event_broadcast"><value name="MESSAGE"><shadow type="text"><field name="TEXT">message1</field></shadow></value></block>
    <block type="event_broadcast_and_wait"><value name="MESSAGE"><shadow type="text"><field name="TEXT">message1</field></shadow></value></block>
  </category>

  <category name="Control" colour="#FFAB19">
    <block type="control_wait"><value name="SECS"><shadow type="math_number"><field name="NUM">1</field></shadow></value></block>
    <block type="control_repeat"><value name="TIMES"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="control_forever"></block>
    <block type="control_if"></block>
    <block type="control_if_else"></block>
    <block type="control_wait_until"></block>
    <block type="control_repeat_until"></block>
    <block type="control_stop"></block>
    <block type="control_start_as_clone"></block>
    <block type="control_create_clone"></block>
    <block type="control_delete_this_clone"></block>
  </category>

  <category name="Sensing" colour="#5CB1D6">
    <block type="sensing_touching"></block>
    <block type="sensing_touching_color"><value name="COLOUR"><shadow type="colour_picker"><field name="COLOUR">#ff0000</field></shadow></value></block>
    <block type="sensing_color_is_touching">
      <value name="COLOUR1"><shadow type="colour_picker"><field name="COLOUR">#ff0000</field></shadow></value>
      <value name="COLOUR2"><shadow type="colour_picker"><field name="COLOUR">#0000ff</field></shadow></value>
    </block>
    <block type="sensing_distance_to"></block>
    <block type="sensing_ask_and_wait"><value name="QUESTION"><shadow type="text"><field name="TEXT">What's your name?</field></shadow></value></block>
    <block type="sensing_answer"></block>
    <block type="sensing_key_pressed"></block>
    <block type="sensing_mouse_down"></block>
    <block type="sensing_mouse_x"></block>
    <block type="sensing_mouse_y"></block>
    <block type="sensing_set_drag_mode"></block>
    <block type="sensing_loudness"></block>
    <block type="sensing_timer"></block>
    <block type="sensing_reset_timer"></block>
    <block type="sensing_of"></block>
    <block type="sensing_current"></block>
    <block type="sensing_days_since_2000"></block>
    <block type="sensing_online"></block>
    <block type="sensing_username"></block>
  </category>

  <category name="Operators" colour="#59C059">
    <block type="operator_add">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_subtract">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_multiply">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_divide">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_random">
      <value name="FROM"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
      <value name="TO"><shadow type="math_number"><field name="NUM">10</field></shadow></value>
    </block>
    <block type="operator_gt">
      <value name="OPERAND1"><shadow type="text"><field name="TEXT"></field></shadow></value>
      <value name="OPERAND2"><shadow type="text"><field name="TEXT">50</field></shadow></value>
    </block>
    <block type="operator_lt">
      <value name="OPERAND1"><shadow type="text"><field name="TEXT"></field></shadow></value>
      <value name="OPERAND2"><shadow type="text"><field name="TEXT">50</field></shadow></value>
    </block>
    <block type="operator_equals">
      <value name="OPERAND1"><shadow type="text"><field name="TEXT"></field></shadow></value>
      <value name="OPERAND2"><shadow type="text"><field name="TEXT">50</field></shadow></value>
    </block>
    <block type="operator_and"></block>
    <block type="operator_or"></block>
    <block type="operator_not"></block>
    <block type="operator_join">
      <value name="STRING1"><shadow type="text"><field name="TEXT">apple </field></shadow></value>
      <value name="STRING2"><shadow type="text"><field name="TEXT">banana</field></shadow></value>
    </block>
    <block type="operator_letter_of">
      <value name="LETTER"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
      <value name="STRING"><shadow type="text"><field name="TEXT">apple</field></shadow></value>
    </block>
    <block type="operator_length"><value name="STRING"><shadow type="text"><field name="TEXT">apple</field></shadow></value></block>
    <block type="operator_contains">
      <value name="STRING1"><shadow type="text"><field name="TEXT">apple</field></shadow></value>
      <value name="STRING2"><shadow type="text"><field name="TEXT">a</field></shadow></value>
    </block>
    <block type="operator_mod">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_round"><value name="NUM"><shadow type="math_number"><field name="NUM"></field></shadow></value></block>
    <block type="operator_mathop"><value name="NUM"><shadow type="math_number"><field name="NUM"></field></shadow></value></block>
  </category>

  <category name="Variables" colour="#FF8C1A" custom="SCRATCH_VARIABLE"></category>
  <category name="My Blocks" colour="#FF6680" custom="SCRATCH_MY_BLOCKS"></category>

  <category name="Pen" colour="#0FBD8C">
    <block type="pen_clear"></block>
    <block type="pen_stamp"></block>
    <block type="pen_penDown"></block>
    <block type="pen_penUp"></block>
    <block type="pen_set_color"><value name="COLOUR"><shadow type="colour_picker"></shadow></value></block>
    <block type="pen_change_param"><value name="VALUE"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="pen_set_param"><value name="VALUE"><shadow type="math_number"><field name="NUM">50</field></shadow></value></block>
    <block type="pen_change_size"><value name="DELTA"><shadow type="math_number"><field name="NUM">1</field></shadow></value></block>
    <block type="pen_set_size"><value name="SIZE"><shadow type="math_number"><field name="NUM">1</field></shadow></value></block>
  </category>
</xml>`;

/** @deprecated Use GAMES_TOOLBOX_XML — kept as alias for older imports. */
export const TOOLBOX_XML = GAMES_TOOLBOX_XML;

/* Hardware & Robotics — logic helpers only; board categories are appended. */
export const HARDWARE_LOGIC_XML = `<xml>
  <label text="Logic" web-class="toolboxSectionLabel"></label>
  <category name="Control" colour="#FFAB19">
    <block type="control_wait"><value name="SECS"><shadow type="math_number"><field name="NUM">1</field></shadow></value></block>
    <block type="control_repeat"><value name="TIMES"><shadow type="math_number"><field name="NUM">10</field></shadow></value></block>
    <block type="control_forever"></block>
    <block type="control_if"></block>
    <block type="control_if_else"></block>
    <block type="control_wait_until"></block>
    <block type="control_repeat_until"></block>
    <block type="control_stop"></block>
  </category>
  <category name="Operators" colour="#59C059">
    <block type="operator_add">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_subtract">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_multiply">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_divide">
      <value name="NUM1"><shadow type="math_number"><field name="NUM"></field></shadow></value>
      <value name="NUM2"><shadow type="math_number"><field name="NUM"></field></shadow></value>
    </block>
    <block type="operator_random">
      <value name="FROM"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
      <value name="TO"><shadow type="math_number"><field name="NUM">10</field></shadow></value>
    </block>
    <block type="operator_gt">
      <value name="OPERAND1"><shadow type="text"><field name="TEXT"></field></shadow></value>
      <value name="OPERAND2"><shadow type="text"><field name="TEXT">50</field></shadow></value>
    </block>
    <block type="operator_lt">
      <value name="OPERAND1"><shadow type="text"><field name="TEXT"></field></shadow></value>
      <value name="OPERAND2"><shadow type="text"><field name="TEXT">50</field></shadow></value>
    </block>
    <block type="operator_equals">
      <value name="OPERAND1"><shadow type="text"><field name="TEXT"></field></shadow></value>
      <value name="OPERAND2"><shadow type="text"><field name="TEXT">50</field></shadow></value>
    </block>
    <block type="operator_and"></block>
    <block type="operator_or"></block>
    <block type="operator_not"></block>
  </category>
  <category name="Variables" colour="#FF6680" custom="ARDUINO_VARIABLE"></category>
  <category name="Math" colour="#5C81A6">
    <block type="math_number"></block>
    <block type="math_trig"></block>
    <block type="math_constant"></block>
    <block type="math_number_property"></block>
    <block type="math_random_float"></block>
  </category>
  <label text="Hardware" web-class="toolboxSectionLabel"></label>
</xml>`;

/* Board-only categories — appended for Hardware & Robotics. */
export const ARDUINO_CATEGORY_XML = `
  <category name="Arduino" colour="#00979D">
    <block type="arduino_pin_mode"></block>
    <block type="arduino_digital_write"></block>
    <block type="arduino_digital_read"></block>
    <block type="arduino_analog_write">
      <value name="VALUE"><shadow type="math_number"><field name="NUM">128</field></shadow></value>
    </block>
    <block type="arduino_analog_read"></block>
    <block type="arduino_delay">
      <value name="MS"><shadow type="math_number"><field name="NUM">1000</field></shadow></value>
    </block>
    <block type="arduino_map">
      <value name="VALUE"><shadow type="math_number"><field name="NUM">512</field></shadow></value>
      <value name="FROM_LOW"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="FROM_HIGH"><shadow type="math_number"><field name="NUM">1023</field></shadow></value>
      <value name="TO_LOW"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="TO_HIGH"><shadow type="math_number"><field name="NUM">255</field></shadow></value>
    </block>
    <block type="arduino_comment"></block>
  </category>

  <category name="Sensors" colour="#5CB1D6">
    <block type="arduino_sensor_ultrasonic">
      <value name="TRIG"><shadow type="math_number"><field name="NUM">7</field></shadow></value>
      <value name="ECHO"><shadow type="math_number"><field name="NUM">8</field></shadow></value>
    </block>
    <block type="arduino_sensor_ir"></block>
    <block type="arduino_sensor_ldr"></block>
    <block type="arduino_sensor_temp"></block>
    <block type="arduino_sensor_humidity"></block>
    <block type="arduino_sensor_pir"></block>
    <block type="arduino_sensor_sound"></block>
    <block type="arduino_sensor_soil"></block>
    <block type="arduino_sensor_potentiometer"></block>
    <block type="arduino_sensor_button"></block>
    <block type="arduino_sensor_line"></block>
  </category>

  <category name="Actuators" colour="#FF8C1A">
    <block type="arduino_act_led"></block>
    <block type="arduino_act_pwm_led">
      <value name="VALUE"><shadow type="math_number"><field name="NUM">128</field></shadow></value>
    </block>
    <block type="arduino_act_rgb">
      <value name="R"><shadow type="math_number"><field name="NUM">255</field></shadow></value>
      <value name="G"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="B"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="arduino_servo_write">
      <value name="ANGLE"><shadow type="math_number"><field name="NUM">90</field></shadow></value>
    </block>
    <block type="arduino_act_bo_motor">
      <value name="SPEED"><shadow type="math_number"><field name="NUM">180</field></shadow></value>
    </block>
    <block type="arduino_act_bo_stop"></block>
    <block type="arduino_tone">
      <value name="FREQ"><shadow type="math_number"><field name="NUM">440</field></shadow></value>
      <value name="MS"><shadow type="math_number"><field name="NUM">200</field></shadow></value>
    </block>
    <block type="arduino_no_tone"></block>
    <block type="arduino_act_buzzer"></block>
    <block type="arduino_act_relay"></block>
  </category>

  <category name="Display &amp; Comms" colour="#9966FF">
    <block type="arduino_serial_begin"></block>
    <block type="arduino_serial_print">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello</field></shadow></value>
    </block>
    <block type="arduino_serial_println">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello</field></shadow></value>
    </block>
    <block type="arduino_lcd_print">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello LCD</field></shadow></value>
    </block>
    <block type="arduino_lcd_clear"></block>
    <block type="arduino_oled_print">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello OLED</field></shadow></value>
    </block>
    <block type="arduino_oled_clear"></block>
    <block type="arduino_bt_print">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hi BT</field></shadow></value>
    </block>
  </category>`;

/* Arduino Uno — same palette chrome as Games (section labels + icon pills).
   Shared Control / Operators / Variables / Math match Games UI; board I/O
   lives under Hardware section categories. */
export const ARDUINO_UNO_TOOLBOX_XML = `<xml>
  <label text="Arduino" web-class="toolboxSectionLabel"></label>
  <category name="Basic" colour="#8B2FF8">
    <block type="arduino_pin_mode"></block>
    <block type="arduino_delay">
      <value name="MS"><shadow type="math_number"><field name="NUM">1000</field></shadow></value>
    </block>
    <block type="arduino_serial_begin"></block>
    <block type="arduino_serial_print">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello</field></shadow></value>
    </block>
    <block type="arduino_serial_println">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello</field></shadow></value>
    </block>
    <block type="arduino_hilo"></block>
    <block type="arduino_comment"></block>
  </category>

  <label text="Program" web-class="toolboxSectionLabel"></label>
  <category name="Loops" colour="#FFAB19">
    <block type="controls_repeat_ext">
      <value name="TIMES"><shadow type="math_number"><field name="NUM">10</field></shadow></value>
    </block>
    <block type="controls_whileUntil"></block>
    <block type="controls_for">
      <field name="VAR">i</field>
      <value name="FROM"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
      <value name="TO"><shadow type="math_number"><field name="NUM">10</field></shadow></value>
      <value name="BY"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
    </block>
    <block type="controls_flow_statements"></block>
  </category>
  <category name="Logic" colour="#9966FF">
    <block type="controls_if"></block>
    <block type="controls_if">
      <mutation else="1"></mutation>
    </block>
    <block type="controls_if">
      <mutation elseif="1" else="1"></mutation>
    </block>
  </category>
  <category name="Operators" colour="#59C059">
    <block type="arduino_number">
      <field name="NUM">0</field>
    </block>
    <block type="logic_compare">
      <value name="A"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="B"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="logic_operation"></block>
    <block type="math_arithmetic">
      <value name="A"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="B"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="math_modulo">
      <value name="DIVIDEND"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="DIVISOR"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="math_single">
      <value name="NUM"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="math_number_property">
      <value name="NUMBER_TO_CHECK"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="math_random_int">
      <value name="FROM"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="TO"><shadow type="math_number"><field name="NUM">100</field></shadow></value>
    </block>
  </category>
  <category name="Variables" colour="#FF6680" custom="ARDUINO_VARIABLE"></category>

  <label text="Hardware" web-class="toolboxSectionLabel"></label>
  <category name="Sensors" colour="#5CB1D6">
    <label text="Generic" web-class="flyoutSubheading"></label>
    <block type="arduino_digital_sensor_is">
      <field name="PIN">2</field>
      <field name="STATE">HIGH</field>
    </block>
    <block type="arduino_digital_read_pin"></block>
    <block type="arduino_analog_read_pin"></block>

    <label text="IR Sensor" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_ir">
      <field name="PIN">2</field>
    </block>
    <block type="arduino_read_ir">
      <field name="PIN">2</field>
      <field name="STATE">LOW</field>
    </block>

    <label text="LDR" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_ldr">
      <field name="PIN">A0</field>
    </block>
    <block type="arduino_ldr_is">
      <field name="PIN">A0</field>
      <field name="OP">GT</field>
      <field name="VALUE">500</field>
    </block>
    <block type="arduino_read_ldr">
      <field name="PIN">A0</field>
    </block>

    <label text="Ultrasonic Sensor" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_ultrasonic">
      <field name="TRIG">9</field>
      <field name="ECHO">10</field>
    </block>
    <block type="arduino_ultrasonic_is">
      <field name="UNIT">CM</field>
      <field name="TRIG">9</field>
      <field name="ECHO">10</field>
      <field name="OP">LT</field>
      <field name="VALUE">20</field>
    </block>
    <block type="arduino_read_ultrasonic">
      <field name="UNIT">CM</field>
      <field name="TRIG">9</field>
      <field name="ECHO">10</field>
    </block>

    <label text="Soil Moisture" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_soil">
      <field name="PIN">A0</field>
    </block>
    <block type="arduino_soil_is">
      <field name="PIN">A0</field>
      <field name="OP">LT</field>
      <field name="VALUE">400</field>
    </block>
    <block type="arduino_read_soil">
      <field name="PIN">A0</field>
    </block>

    <label text="Temperature and Humidity" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_dht11">
      <field name="PIN">2</field>
    </block>
    <block type="arduino_temp_is">
      <field name="PIN">2</field>
      <field name="OP">GT</field>
      <field name="VALUE">30</field>
    </block>
    <block type="arduino_humidity_is">
      <field name="PIN">2</field>
      <field name="OP">GT</field>
      <field name="VALUE">60</field>
    </block>
    <block type="arduino_read_dht_temp">
      <field name="PIN">2</field>
    </block>
    <block type="arduino_read_dht_humidity">
      <field name="PIN">2</field>
    </block>

    <label text="Sound Sensor" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_sound">
      <field name="PIN">A0</field>
    </block>
    <block type="arduino_sound_is">
      <field name="PIN">A0</field>
      <field name="OP">GT</field>
      <field name="VALUE">400</field>
    </block>
    <block type="arduino_read_sound">
      <field name="PIN">A0</field>
    </block>

    <label text="PIR Motion" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_pir">
      <field name="PIN">2</field>
    </block>
    <block type="arduino_read_pir">
      <field name="PIN">2</field>
      <field name="STATE">HIGH</field>
    </block>

    <label text="Capacitive Touch" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_touch">
      <field name="PIN">4</field>
    </block>
    <block type="arduino_read_touch">
      <field name="PIN">4</field>
      <field name="STATE">HIGH</field>
    </block>

    <label text="MQ-2 Gas / Smoke" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_mq2">
      <field name="PIN">A0</field>
    </block>
    <block type="arduino_mq2_is">
      <field name="PIN">A0</field>
      <field name="OP">GT</field>
      <field name="VALUE">300</field>
    </block>
    <block type="arduino_read_mq2">
      <field name="PIN">A0</field>
    </block>

    <label text="Flame Sensor" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_flame">
      <field name="PIN">A0</field>
    </block>
    <block type="arduino_flame_is">
      <field name="PIN">A0</field>
      <field name="OP">LT</field>
      <field name="VALUE">400</field>
    </block>
    <block type="arduino_read_flame">
      <field name="PIN">A0</field>
    </block>

    <label text="Rain Sensor" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_rain">
      <field name="PIN">A0</field>
    </block>
    <block type="arduino_rain_is">
      <field name="PIN">A0</field>
      <field name="OP">LT</field>
      <field name="VALUE">500</field>
    </block>
    <block type="arduino_read_rain">
      <field name="PIN">A0</field>
    </block>
  </category>
  <category name="Output" colour="#FF6680">
    <label text="Generic" web-class="flyoutSubheading"></label>
    <block type="arduino_set_digital"></block>
    <block type="arduino_set_pwm">
      <value name="VALUE"><shadow type="math_number"><field name="NUM">128</field></shadow></value>
    </block>

    <label text="LED" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_led">
      <field name="PIN">13</field>
    </block>
    <block type="arduino_set_led">
      <field name="PIN">13</field>
      <field name="STATE">HIGH</field>
    </block>
    <block type="arduino_toggle_led">
      <field name="PIN">13</field>
    </block>

    <label text="Buzzer" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_buzzer">
      <field name="PIN">8</field>
    </block>
    <block type="arduino_buzzer_state">
      <field name="PIN">8</field>
      <field name="STATE">HIGH</field>
    </block>
    <block type="arduino_buzzer_tone">
      <value name="FREQ"><shadow type="math_number"><field name="NUM">440</field></shadow></value>
      <value name="MS"><shadow type="math_number"><field name="NUM">200</field></shadow></value>
    </block>

    <label text="L293D Motor Driver" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_l293d"></block>
    <block type="arduino_l293d_dir"></block>
    <block type="arduino_l293d_speed">
      <value name="SPEED"><shadow type="math_number"><field name="NUM">150</field></shadow></value>
    </block>
    <block type="arduino_l293d_stop"></block>

    <label text="L298N Motor Driver" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_l298n_a"></block>
    <block type="arduino_setup_l298n_b"></block>
    <block type="arduino_l298n_dir"></block>
    <block type="arduino_l298n_speed">
      <value name="SPEED"><shadow type="math_number"><field name="NUM">150</field></shadow></value>
    </block>
    <block type="arduino_l298n_stop"></block>

    <label text="Servo Motors" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_servo">
      <field name="MODEL">SG90</field>
      <field name="PIN">9</field>
    </block>
    <block type="arduino_servo_move">
      <field name="PIN">9</field>
      <value name="ANGLE"><shadow type="math_number"><field name="NUM">90</field></shadow></value>
      <value name="SPEED"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="arduino_servo_increase">
      <field name="PIN">9</field>
      <value name="DELTA"><shadow type="math_number"><field name="NUM">10</field></shadow></value>
    </block>
    <block type="arduino_servo_decrease">
      <field name="PIN">9</field>
      <value name="DELTA"><shadow type="math_number"><field name="NUM">10</field></shadow></value>
    </block>

    <label text="16×2 LCD" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_lcd">
      <field name="MODE">I2C</field>
      <field name="SDA">A4</field>
      <field name="SCL">A5</field>
      <field name="RS">12</field>
      <field name="E">11</field>
      <field name="D4">5</field>
      <field name="D5">4</field>
      <field name="D6">3</field>
      <field name="D7">2</field>
    </block>
    <block type="arduino_lcd_clear_io"></block>
    <block type="arduino_lcd_cursor">
      <value name="ROW"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="COL"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="arduino_lcd_print_io">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello</field></shadow></value>
    </block>
    <block type="arduino_lcd_print_at">
      <value name="ROW"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="COL"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello</field></shadow></value>
    </block>

    <label text="0.93″ OLED" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_oled">
      <field name="SDA">A4</field>
      <field name="SCL">A5</field>
      <field name="ADDR">0x3C</field>
    </block>
    <block type="arduino_oled_clear_io"></block>
    <block type="arduino_oled_cursor">
      <value name="X"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="Y"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="arduino_oled_print_io">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello</field></shadow></value>
    </block>
    <block type="arduino_oled_show"></block>

    <label text="8×8 LED Matrix" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_matrix">
      <field name="DIN">12</field>
      <field name="CLK">11</field>
      <field name="CS">10</field>
    </block>
    <block type="arduino_matrix_clear"></block>
    <block type="arduino_matrix_set_led">
      <value name="ROW"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="COL"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="arduino_matrix_pattern"></block>
    <block type="arduino_matrix_char"></block>

    <label text="Single Digit 7-Segment" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_7seg"></block>
    <block type="arduino_7seg_digit">
      <value name="DIGIT"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="arduino_7seg_dp"></block>
    <block type="arduino_7seg_clear"></block>

    <label text="4-Digit 7-Segment" web-class="flyoutSubheading"></label>
    <block type="arduino_setup_4digit"></block>
    <block type="arduino_4digit_number">
      <value name="VALUE"><shadow type="math_number"><field name="NUM">1234</field></shadow></value>
    </block>
    <block type="arduino_4digit_digit">
      <value name="DIGIT"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="POS"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
    </block>
    <block type="arduino_4digit_dp">
      <value name="POS"><shadow type="math_number"><field name="NUM">1</field></shadow></value>
    </block>
    <block type="arduino_4digit_clear"></block>
  </category>
</xml>`;

/** Dropped into a fresh Arduino Uno project so setup/loop always exist. */
export const ARDUINO_UNO_STARTER_XML =
  '<xml><block type="arduino_setup_loop" x="60" y="50"></block></xml>';

export const EDINNO_CATEGORY_XML = `
  <category name="Robobuild" colour="#E85D04">
    <block type="edinno_on_start"></block>
    <block type="edinno_forever"></block>
    <block type="edinno_wait">
      <value name="MS"><shadow type="math_number"><field name="NUM">500</field></shadow></value>
    </block>
    <block type="edinno_say">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello Robobuild!</field></shadow></value>
    </block>
    <block type="edinno_connect_motor"></block>
    <block type="edinno_connect_sensor_s"></block>
    <block type="edinno_connect_advanced"></block>
    <block type="edinno_comment"></block>
  </category>

  <category name="Sensors" colour="#5CB1D6">
    <block type="edinno_button_left"></block>
    <block type="edinno_button_right"></block>
    <block type="edinno_ir_sensor"></block>
    <block type="edinno_line_sensor_port"></block>
    <block type="edinno_light_sensor"></block>
    <block type="edinno_sound_sensor"></block>
    <block type="edinno_temp_sensor"></block>
    <block type="edinno_ultrasonic_port"></block>
    <block type="edinno_touch_sensor"></block>
  </category>

  <category name="Actuators" colour="#FF8C1A">
    <block type="edinno_motor_run">
      <value name="SPEED"><shadow type="math_number"><field name="NUM">150</field></shadow></value>
    </block>
    <block type="edinno_motor_stop_port"></block>
    <block type="edinno_motors_drive">
      <value name="SPEED"><shadow type="math_number"><field name="NUM">150</field></shadow></value>
    </block>
    <block type="edinno_servo_port">
      <value name="ANGLE"><shadow type="math_number"><field name="NUM">90</field></shadow></value>
    </block>
    <block type="edinno_buzzer_beep">
      <value name="MS"><shadow type="math_number"><field name="NUM">200</field></shadow></value>
    </block>
    <block type="edinno_buzzer_off"></block>
    <block type="edinno_matrix_set_pixel">
      <value name="ROW"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="COL"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="R"><shadow type="math_number"><field name="NUM">255</field></shadow></value>
      <value name="G"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="B"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
    <block type="edinno_matrix_fill">
      <value name="R"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="G"><shadow type="math_number"><field name="NUM">80</field></shadow></value>
      <value name="B"><shadow type="math_number"><field name="NUM">255</field></shadow></value>
    </block>
    <block type="edinno_matrix_clear"></block>
    <block type="edinno_matrix_brightness">
      <value name="LEVEL"><shadow type="math_number"><field name="NUM">80</field></shadow></value>
    </block>
    <block type="edinno_matrix_draw_row">
      <value name="ROW"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="R"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
      <value name="G"><shadow type="math_number"><field name="NUM">255</field></shadow></value>
      <value name="B"><shadow type="math_number"><field name="NUM">0</field></shadow></value>
    </block>
  </category>

  <category name="Display &amp; Comms" colour="#9966FF">
    <block type="edinno_oled_print">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello OLED</field></shadow></value>
    </block>
    <block type="edinno_oled_clear"></block>
    <block type="edinno_lcd_print">
      <value name="TEXT"><shadow type="text"><field name="TEXT">Hello LCD</field></shadow></value>
    </block>
    <block type="edinno_lcd_clear"></block>
    <block type="edinno_brain_print">
      <value name="TEXT"><shadow type="text"><field name="TEXT">log</field></shadow></value>
    </block>
  </category>`;

function xy(x, y) { return ' x="' + x + '" y="' + y + '"'; }
function num(n) { return '<shadow type="math_number"><field name="NUM">' + n + '</field></shadow>'; }
function txt(t) { return '<shadow type="text"><field name="TEXT">' + t + '</field></shadow>'; }
function keyPressed(key) {
  return '<block type="sensing_key_pressed"><field name="KEY">' + key + '</field></block>';
}
function keyIf(key, inner, nextXml) {
  return (
    '<block type="control_if">' +
      '<value name="CONDITION">' + keyPressed(key) + '</value>' +
      '<statement name="SUBSTACK">' + inner + '</statement>' +
      (nextXml ? '<next>' + nextXml + '</next>' : '') +
    '</block>'
  );
}
function changeX(n) {
  return '<block type="motion_change_x"><value name="DX">' + num(n) + '</value></block>';
}
function changeY(n) {
  return '<block type="motion_change_y"><value name="DY">' + num(n) + '</value></block>';
}
function gotoXY(x, y, nextXml) {
  return (
    '<block type="motion_goto_xy"><value name="X">' + num(x) + '</value><value name="Y">' + num(y) + '</value>' +
    (nextXml ? '<next>' + nextXml + '</next>' : '') +
    '</block>'
  );
}

/* Pen spiral using only Games toolbox blocks (pen + control_repeat + motion). */
const SPIRAL_XML =
  '<xml><block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
    '<next><block type="pen_clear"><next>' +
      '<block type="pen_set_color"><value name="COLOUR"><shadow type="colour_picker"><field name="COLOUR">#ff6680</field></shadow></value><next>' +
        '<block type="pen_set_size"><value name="SIZE">' + num(2) + '</value><next>' +
          '<block type="pen_penDown"><next>' +
            '<block type="control_repeat"><value name="TIMES">' + num(36) + '</value>' +
              '<statement name="DO">' +
                '<block type="motion_move_steps"><value name="STEPS">' + num(12) + '</value>' +
                  '<next><block type="motion_turn_right"><value name="DEGREES">' + num(10) + '</value></block></next>' +
                '</block>' +
              '</statement>' +
            '</block>' +
          '</next></block>' +
        '</next></block>' +
      '</next></block>' +
    '</next></block></next>' +
  '</block></xml>';

const GAME_STARTER_XML =
  '<xml><block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
    '<next><block type="looks_say"><value name="MESSAGE">' + txt('Use the arrows!') + '</value>' +
      '<next><block type="control_forever"><statement name="DO">' +
        keyIf('ArrowRight', changeX(6), '<block type="motion_bounce_if_on_edge"></block>') +
      '</statement></block></next>' +
    '</block></next>' +
  '</block></xml>';

const TURTLE_XML = SPIRAL_XML;

const MATH_XML =
  '<xml><block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
    '<next><block type="pen_clear"><next>' +
      '<block type="pen_penDown"><next>' +
        '<block type="control_repeat"><value name="TIMES">' + num(36) + '</value>' +
          '<statement name="DO">' +
            '<block type="motion_move_steps"><value name="STEPS">' + num(50) + '</value>' +
              '<next><block type="motion_turn_right"><value name="DEGREES">' + num(170) + '</value></block></next>' +
            '</block>' +
          '</statement>' +
        '</block>' +
      '</next></block>' +
    '</next></block></next>' +
  '</block></xml>';

const MUSIC_XML =
  '<xml><block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
    '<next><block type="control_repeat"><value name="TIMES">' + num(8) + '</value>' +
      '<statement name="DO">' +
        '<block type="sound_play_until_done"><field name="SOUND">Beep</field>' +
          '<next><block type="control_wait"><value name="SECS">' + num(0.15) + '</value>' +
            '<next><block type="sound_play_until_done"><field name="SOUND">Pop</field></block></next>' +
          '</block></next>' +
        '</block>' +
      '</statement>' +
    '</block></next>' +
  '</block></xml>';

/* Scratch-style forever bounce — default blank / curriculum starter */
const SCRATCH_FOREVER_XML =
  '<xml>' +
  '<block type="event_when_flag_clicked" x="20" y="20">' +
    '<next><block type="control_forever">' +
      '<statement name="DO">' +
        '<block type="motion_move_steps"><value name="STEPS"><shadow type="math_number"><field name="NUM">10</field></shadow></value>' +
          '<next><block type="motion_bounce_if_on_edge"></block></next>' +
        '</block>' +
      '</statement>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

const SCRATCH_ASK_XML =
  '<xml>' +
  '<block type="event_when_flag_clicked" x="20" y="20">' +
    '<next><block type="sensing_ask_and_wait">' +
      '<value name="QUESTION"><shadow type="text"><field name="TEXT">What is your name?</field></shadow></value>' +
      '<next><block type="looks_say_for_seconds">' +
        '<value name="MESSAGE"><block type="sensing_answer"></block></value>' +
        '<value name="SECS"><shadow type="math_number"><field name="NUM">2</field></shadow></value>' +
      '</block></next>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

const SCRATCH_FOLLOW_XML =
  '<xml>' +
  '<block type="event_when_flag_clicked" x="20" y="20">' +
    '<next><block type="control_forever">' +
      '<statement name="DO">' +
        '<block type="motion_point_towards"><field name="TARGET">_mouse_</field>' +
          '<next><block type="motion_move_steps"><value name="STEPS"><shadow type="math_number"><field name="NUM">5</field></shadow></value></block></next>' +
        '</block>' +
      '</statement>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

const BLANK_XML = '<xml></xml>';

/* Classic blink: pin 13 LED on/off every second. */
const ARDUINO_XML =
  '<xml>' +
  '<block type="arduino_setup" x="20" y="20">' +
    '<next><block type="arduino_pin_mode"><field name="PIN">13</field><field name="MODE">OUTPUT</field></block></next>' +
  '</block>' +
  '<block type="arduino_loop" x="20" y="140">' +
    '<next><block type="arduino_digital_write"><field name="PIN">13</field><field name="STATE">HIGH</field>' +
      '<next><block type="arduino_delay"><value name="MS"><shadow type="math_number"><field name="NUM">1000</field></shadow></value>' +
        '<next><block type="arduino_digital_write"><field name="PIN">13</field><field name="STATE">LOW</field>' +
          '<next><block type="arduino_delay"><value name="MS"><shadow type="math_number"><field name="NUM">1000</field></shadow></value></block></next>' +
        '</block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

const EDINNO_XML =
  '<xml>' +
  '<block type="edinno_on_start" x="20" y="20">' +
    '<next><block type="edinno_connect_motor"><field name="PORT">M1</field>' +
      '<next><block type="edinno_connect_motor"><field name="PORT">M2</field>' +
        '<next><block type="edinno_say"><value name="TEXT"><shadow type="text"><field name="TEXT">Hello Robobuild!</field></shadow></value></block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>' +
  '<block type="edinno_forever" x="20" y="180">' +
    '<next><block type="edinno_motor_run"><field name="PORT">M1</field><field name="DIR">CW</field>' +
      '<value name="SPEED"><shadow type="math_number"><field name="NUM">120</field></shadow></value>' +
      '<next><block type="edinno_wait"><value name="MS"><shadow type="math_number"><field name="NUM">400</field></shadow></value>' +
        '<next><block type="edinno_motor_stop_port"><field name="PORT">M1</field>' +
          '<next><block type="edinno_matrix_set_pixel">' +
            '<value name="ROW"><shadow type="math_number"><field name="NUM">0</field></shadow></value>' +
            '<value name="COL"><shadow type="math_number"><field name="NUM">0</field></shadow></value>' +
            '<value name="R"><shadow type="math_number"><field name="NUM">255</field></shadow></value>' +
            '<value name="G"><shadow type="math_number"><field name="NUM">0</field></shadow></value>' +
            '<value name="B"><shadow type="math_number"><field name="NUM">0</field></shadow></value>' +
          '</block></next>' +
        '</block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

export const STARTER_XML = {
  animation: SPIRAL_XML, game: GAME_STARTER_XML, turtle: TURTLE_XML,
  math: MATH_XML, music: MUSIC_XML, arduino: ARDUINO_XML, edinno: EDINNO_XML,
  blank: BLANK_XML, scratchForever: SCRATCH_FOREVER_XML,
};

export const GAME_TEMPLATES = {
  pong:
    '<xml>' +
    '<block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
      '<next><block type="looks_say"><value name="MESSAGE">' + txt('Use ↑ ↓') + '</value>' +
        '<next><block type="control_forever"><statement name="DO">' +
          keyIf('ArrowUp', changeY(6),
            keyIf('ArrowDown', changeY(-6),
              '<block type="motion_bounce_if_on_edge"></block>')) +
        '</statement></block></next>' +
      '</block></next>' +
    '</block>' +
    '</xml>',

  breakout:
    '<xml>' +
    '<block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
      '<next>' + gotoXY(0, -160,
        '<block type="looks_say"><value name="MESSAGE">' + txt('Slide with ← →') + '</value>' +
          '<next><block type="control_forever"><statement name="DO">' +
            keyIf('ArrowLeft', changeX(-8),
              keyIf('ArrowRight', changeX(8),
                '<block type="motion_bounce_if_on_edge"></block>')) +
          '</statement></block></next>' +
        '</block>'
      ) +
    '</next></block>' +
    '</xml>',

  spaceInvaders:
    '<xml>' +
    '<block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
      '<next><block type="looks_switch_backdrop"><field name="BACKDROP">space</field>' +
        '<next><block type="looks_switch_costume"><field name="COSTUME">spaceship</field>' +
          '<next>' + gotoXY(0, -160,
            '<block type="looks_say"><value name="MESSAGE">' + txt('← → and space to shoot') + '</value>' +
              '<next><block type="control_forever"><statement name="DO">' +
                keyIf('ArrowLeft', changeX(-6),
                  keyIf('ArrowRight', changeX(6))) +
              '</statement></block></next>' +
            '</block>'
          ) +
        '</next></block>' +
      '</next></block></next>' +
    '</block>' +
    '<block type="event_when_key_pressed"' + xy(20, 280) + '><field name="KEY">space</field>' +
      '<next><block type="control_create_clone"><field name="TARGET">_myself_</field>' +
        '<next><block type="sound_start"><field name="SOUND">Pop</field></block></next>' +
      '</block></next>' +
    '</block>' +
    '<block type="control_start_as_clone"' + xy(20, 400) + '>' +
      '<next><block type="motion_point_in_direction"><value name="DIR">' + num(0) + '</value>' +
        '<next><block type="control_repeat"><value name="TIMES">' + num(22) + '</value>' +
          '<statement name="DO">' +
            '<block type="motion_move_steps"><value name="STEPS">' + num(12) + '</value></block>' +
          '</statement>' +
          '<next><block type="control_delete_this_clone"></block></next>' +
        '</block></next>' +
      '</block></next>' +
    '</block>' +
    '</xml>',

  flappy:
    '<xml>' +
    '<block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
      '<next><block type="looks_switch_backdrop"><field name="BACKDROP">sky</field>' +
        '<next><block type="looks_say"><value name="MESSAGE">' + txt('Press space to flap') + '</value>' +
          '<next><block type="control_forever"><statement name="DO">' +
            '<block type="motion_change_y"><value name="DY">' + num(-5) + '</value>' +
              '<next>' + keyIf('space', changeY(14),
                '<block type="motion_bounce_if_on_edge"></block>') +
              '</next>' +
            '</block>' +
          '</statement></block></next>' +
        '</block></next>' +
      '</next></block></next>' +
    '</block>' +
    '</xml>',

  maze:
    '<xml>' +
    '<block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
      '<next>' + gotoXY(-140, -140,
        '<block type="looks_say"><value name="MESSAGE">' + txt('Drive with arrows') + '</value>' +
          '<next><block type="control_forever"><statement name="DO">' +
            keyIf('ArrowUp', changeY(5),
              keyIf('ArrowDown', changeY(-5),
                keyIf('ArrowLeft', changeX(-5),
                  keyIf('ArrowRight', changeX(5),
                    '<block type="motion_bounce_if_on_edge"></block>')))) +
          '</statement></block></next>' +
        '</block>'
      ) +
    '</next></block>' +
    '</xml>',

  catchStars:
    '<xml>' +
    '<block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
      '<next>' + gotoXY(0, -160,
        '<block type="looks_say"><value name="MESSAGE">' + txt('← → move, space to catch') + '</value>' +
          '<next><block type="control_forever"><statement name="DO">' +
            keyIf('ArrowLeft', changeX(-7),
              keyIf('ArrowRight', changeX(7),
                '<block type="motion_bounce_if_on_edge"></block>')) +
          '</statement></block></next>' +
        '</block>'
      ) +
    '</next></block>' +
    '<block type="event_when_key_pressed"' + xy(20, 280) + '><field name="KEY">space</field>' +
      '<next><block type="looks_say"><value name="MESSAGE">' + txt('Got a star!') + '</value>' +
        '<next><block type="sound_start"><field name="SOUND">Cheer</field></block></next>' +
      '</block></next>' +
    '</block>' +
    '</xml>',

  snake:
    '<xml>' +
    '<block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
      '<next><block type="motion_point_in_direction"><value name="DIR">' + num(90) + '</value>' +
        '<next><block type="control_forever"><statement name="DO">' +
          '<block type="motion_move_steps"><value name="STEPS">' + num(6) + '</value>' +
            '<next><block type="motion_bounce_if_on_edge"></block></next>' +
          '</block>' +
        '</statement></block></next>' +
      '</block></next>' +
    '</block>' +
    '<block type="event_when_key_pressed"' + xy(20, 220) + '><field name="KEY">ArrowRight</field>' +
      '<next><block type="motion_point_in_direction"><value name="DIR">' + num(90) + '</value></block></next>' +
    '</block>' +
    '<block type="event_when_key_pressed"' + xy(20, 300) + '><field name="KEY">ArrowLeft</field>' +
      '<next><block type="motion_point_in_direction"><value name="DIR">' + num(-90) + '</value></block></next>' +
    '</block>' +
    '<block type="event_when_key_pressed"' + xy(20, 380) + '><field name="KEY">ArrowUp</field>' +
      '<next><block type="motion_point_in_direction"><value name="DIR">' + num(0) + '</value></block></next>' +
    '</block>' +
    '<block type="event_when_key_pressed"' + xy(20, 460) + '><field name="KEY">ArrowDown</field>' +
      '<next><block type="motion_point_in_direction"><value name="DIR">' + num(180) + '</value></block></next>' +
    '</block>' +
    '</xml>',

  drawingCanvas: SPIRAL_XML,

  gestureShooter:
    '<xml>' +
    '<block type="event_when_flag_clicked"' + xy(20, 20) + '>' +
      '<next><block type="looks_say"><value name="MESSAGE">' + txt('Click me!') + '</value></block></next>' +
    '</block>' +
    '<block type="event_when_this_sprite_clicked"' + xy(20, 140) + '>' +
      '<next><block type="sound_start"><field name="SOUND">Pop</field>' +
        '<next><block type="looks_say"><value name="MESSAGE">' + txt('Pew!') + '</value></block></next>' +
      '</block></next>' +
    '</block>' +
    '</xml>',

  scratchForever: SCRATCH_FOREVER_XML,
  scratchAsk: SCRATCH_ASK_XML,
  scratchFollow: SCRATCH_FOLLOW_XML,
};
