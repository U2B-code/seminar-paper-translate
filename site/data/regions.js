/* Hand-written overlays for content that is only an image in the PDF.
   Coordinates are PDF points (page 595.28 x 841.89). p = 0-based page index. */
window.REGIONS = {
  /* "อธิบาย" badge on each figure/table: Thai explanation of what it shows */
  figures: [
    { p: 2, r: [116, 81, 471, 284], title: "รูปที่ 1 · สถาปัตยกรรมของระบบ",
      body: [
        "ภาพรวมการไหลของข้อมูลทั้งระบบ อ่านจากขวาบนทวนเข็มนาฬิกา:",
        "① <b>ศูนย์ดูแลผู้สูงอายุ (Elderly care center)</b>: ผู้สูงอายุ (Elder) สวม <b>UWB Tag</b> ที่เอว มี <b>UWB Anchor</b> 4 ตัวติดที่มุมห้อง คอยรับสัญญาณ",
        "② <b>Sensor data</b> (ข้อมูลความเร่ง + เวลา TDoA) ถูกส่งไปยัง <b>Local Server</b> ซึ่งมี <b>RTLS Server</b> คำนวณตำแหน่ง เก็บลง <b>RTLS Database</b> และส่งให้ <b>Pattern Analyzer (PAS)</b> วิเคราะห์การเดิน",
        "③ ผลลัพธ์แบบ <b>Real-time data</b> วิ่งผ่าน Internet ไปยัง <b>Cloud Server</b> ที่มี <b>MOM</b> (ตัวกลางรับส่งข้อความ), <b>Event repository</b> (เก็บประวัติ) และ <b>HTTP Server</b> ที่รัน <b>InPoSEC Web App</b>",
        "④ <b>Caregivers</b> (ผู้ดูแล/บุคลากรการแพทย์) ใช้คอมพิวเตอร์ แท็บเล็ต มือถือ รับข้อมูลเรียลไทม์ (เส้นประ) และเรียกดูข้อมูลผ่าน HTTP request/response (เส้นทึบ)"
      ] },
    { p: 3, r: [79, 81, 509, 203], title: "รูปที่ 2 · อุปกรณ์ UWB",
      body: [
        "(a) <b>แท็ก UWB</b>: อุปกรณ์ขนาดเล็กที่ผู้สูงอายุสวม (ส่งสัญญาณ + มีเซนเซอร์ความเร่ง 3 แกน)",
        "(b) <b>แองเคอร์ UWB</b>: ตัวรับสัญญาณที่ติดตั้งอยู่กับที่ ใช้เป็นจุดอ้างอิง",
        "(c) แผนภาพการสื่อสาร: แท็ก 1 ตัวส่งสัญญาณไปยังแองเคอร์หลายตัว แต่ละตัวรับได้ในเวลาต่างกันเล็กน้อย (TDoA) → RTLS ใช้ผลต่างเวลานี้คำนวณตำแหน่ง",
        "ทั้งหมดเป็นของแพลตฟอร์ม SEWIO UWB RTLS [17]"
      ] },
    { p: 4, r: [63, 101, 525, 560], title: "ตารางที่ 1 · คุณลักษณะ 17 ตัว",
      body: [
        "ตารางนี้เป็นรูปภาพในต้นฉบับ <b>คลิกแต่ละแถวเพื่อดูคำแปล</b>",
        "4 แถวแรก (Mean, Min, Max, SD) × 3 แกน = <b>12 คุณลักษณะ</b> ใช้จำแนกกิจกรรม (เดิน/ยืน/นั่ง/นอน) จากหน้าต่างเวลา 3 วินาที",
        "5 แถวหลัง = <b>คุณลักษณะการเดิน</b> ใช้ตรวจจับภาวะเปราะบาง คำนวณทุก ๆ การเดิน 10 เมตร: ความยาวก้าว (1), ความถี่ก้าว (2), ความเร็วการเดิน (3), RMS ความเร่ง (4), ความสม่ำเสมอของก้าว (5)",
        "รวม 12 + 5 = 17 ตามที่ระบุในส่วน 4.1"
      ] },
    { p: 6, r: [70, 81, 274, 378], title: "รูปที่ 3 · รหัสเทียมของอัลกอริทึม",
      body: [
        "รหัสเทียมเป็นรูปภาพในต้นฉบับ <b>คลิกแต่ละบรรทัดเพื่อดูคำอธิบาย</b>",
        "<b>INIT()</b> บรรทัด 4–9: สร้างหน้าต่างระยะทาง 10 m (dWin), โหลดข้อมูลฝึก และฝึกแบบจำลอง FDmodel — ระยะ <i>initialization</i>",
        "<b>FRAILTYDETECTION()</b> บรรทัด 12–23: ทุกเหตุการณ์ที่เข้ามา → ถ้ากำลังเดิน → กรองสัญญาณ → นับก้าวสะสม → ใส่ลงหน้าต่างระยะทาง — ระยะ <i>data preparation</i>",
        "<b>CALLBACKFUNC()</b> บรรทัด 26–33: เมื่อเดินครบ 10 m → คำนวณคุณลักษณะการเดิน → แบบจำลองทำนาย → ถ้าเป็น \"OAM\" ส่งแจ้งเตือนและรีเซ็ตจำนวนก้าว — ระยะ <i>inference</i>"
      ] },
    { p: 7, r: [64, 81, 524, 361], title: "รูปที่ 4 · หน้าจอแอป InPoSEC",
      body: [
        "(a) ติดตามตำแหน่งผู้สูงอายุบนแผนผังอาคารแบบเรียลไทม์",
        "(b) หน้าตรวจจับภาวะเปราะบาง: แจ้งเตือนและดูรายละเอียดอาการ",
        "(c) Geo-fencing: กำหนดพื้นที่อันตราย ถ้าผู้สูงอายุเดินเข้าไปจะแจ้งเตือน",
        "(d) การแจ้งเตือนผู้ดูแลผ่านแอป LINE"
      ] },
    { p: 8, r: [76, 81, 511, 203], title: "รูปที่ 5 · การเก็บข้อมูลภาคสนาม",
      body: [
        "ภาพถ่ายการเก็บข้อมูลจริงที่ศูนย์บริการสาธารณสุข 56 ทับเจริญ: ผู้เข้าร่วมสวมแท็กที่เอวและเดินในพื้นที่ที่ติดตั้งแองเคอร์ 4 ตัว คนละ 5 นาที"
      ] },
    { p: 9, r: [77, 81, 511, 468], title: "รูปที่ 6 · ความแม่นยำและเมทริกซ์ความสับสน",
      body: [
        "(a) กราฟแท่งความแม่นยำแยกตามกลุ่ม (YA / HOA / OAM) ของ 5 แบบจำลอง — ทุกแบบจำลอง YA ได้ง่ายสุด, HOA ยากสุด",
        "(b)–(f) <b>เมทริกซ์ความสับสน</b>: แถว = กลุ่มจริง (Actual Class), คอลัมน์ = กลุ่มที่ทำนาย (Predicted Class) ตัวเลขบนเส้นทแยง = ทำนายถูก",
        "อ่าน RF (e): OAM จริง ทำนายถูก 85.09%, ผิดเป็น HOA 8.40%; HOA จริง ถูก 81.35%, ผิดเป็น OAM 15.78%",
        "ประเด็นสำคัญ: ความผิดพลาดส่วนใหญ่อยู่ระหว่าง <b>HOA ↔ OAM</b> เพราะผู้สูงอายุทั้งสองกลุ่มเดินคล้ายกัน; SVM แย่สุด (HOA ถูกเพียง 61.27%)"
      ] },
    { p: 10, r: [140, 82, 447, 202], title: "รูปที่ 7 · ตัวชี้วัดการประเมิน",
      body: [
        "ตาราง Accuracy, Recall, F1-score และ FP rate ของ 5 แบบจำลอง",
        "<b>RF ดีที่สุดทุกตัว</b>: Accuracy 87.32%, Recall 0.873, F1 0.873, FP rate 0.063 (= 6.3%)",
        "อันดับ 2 คือ XGB (85.98%), ตามด้วย DT (81.76%), MLP (78.59%), SVM แย่สุด (72.18%, FP rate 0.141)",
        "FP rate ต่ำ = เตือนผิดน้อย ซึ่งสำคัญมากเมื่อใช้งานจริงกับผู้ดูแล"
      ] },
    { p: 10, r: [61, 242, 283, 381], title: "รูปที่ 8 · กราฟ ROC",
      body: [
        "แกน X = อัตราผลบวกลวง (False Positive Rate), แกน Y = อัตราผลบวกจริง (True Positive Rate) — เส้นยิ่งโค้งชิดมุมซ้ายบนยิ่งดี",
        "AUC (พื้นที่ใต้เส้น): RF 0.95 > XGB 0.93 > MLP 0.86 > DT 0.85 > SVM 0.81",
        "AUC > 0.9 ถือว่าแยกกลุ่มได้ดีเยี่ยม"
      ] },
    { p: 11, r: [66, 81, 522, 361], title: "รูปที่ 9 · ประสิทธิภาพการประมวลผลกระแสข้อมูล",
      body: [
        "(a) ข้อความที่ส่ง (แท่งเข้ม) เทียบที่รับได้ (แท่งอ่อน): ถึง 1,000 ผู้ใช้รับได้ครบ, เกินจากนั้นรับได้คงที่ ~1,000,000 ข้อความ",
        "→ อัตราผิดพลาด ≈ 1 − 1M/1.2M ≈ 16%, 1 − 1M/1.4M ≈ 28%, 1 − 1M/2M = 50% ตรงกับในเนื้อความ",
        "(b) Throughput เพิ่มเป็นเส้นตรงจนอิ่มตัวที่ ~332 ข้อความ/วินาที ที่ 1,000 ผู้ใช้ (= 1,000 ผู้ใช้ ÷ ส่งทุก 3 วินาที ≈ 333)",
        "(c) ที่ 1,000 ผู้ใช้ จำนวนธุรกรรมต่อวินาทีคงที่ ~332 ตลอดการทดสอบ",
        "(d) เวลาตอบสนองเฉลี่ยคงที่ ~3 ms (ช่วงแรกสูงเพราะระบบเพิ่งเริ่ม)"
      ] }
  ],

  /* Table 1 rows (p.5): clickable overlays */
  table1: { p: 4, x0: 63, x1: 525, rows: [
    [101.0, 116.0, "Feature | Description", "คุณลักษณะ | คำอธิบาย"],
    [116.0, 138.0, "Mean — Average acceleration values along the three axes (X, Y, and Z)",
      "ค่าเฉลี่ย (Mean) — ค่าเฉลี่ยของความเร่งตามแกนทั้งสาม (X, Y และ Z)"],
    [138.0, 160.5, "Min — The minimum acceleration within the window along the three axes (X, Y, and Z)",
      "ค่าต่ำสุด (Min) — ความเร่งต่ำสุดภายในหน้าต่างข้อมูล ตามแกนทั้งสาม (X, Y และ Z)"],
    [160.5, 182.5, "Max — The maximum acceleration within the window along the three axes (X, Y, and Z)",
      "ค่าสูงสุด (Max) — ความเร่งสูงสุดภายในหน้าต่างข้อมูล ตามแกนทั้งสาม (X, Y และ Z)"],
    [182.5, 215.5, "Standard deviation — The standard deviation in the acceleration values within the window along the three axes (X, Y, and Z)",
      "ส่วนเบี่ยงเบนมาตรฐาน (SD) — การกระจายตัวของค่าความเร่งภายในหน้าต่างข้อมูล ตามแกนทั้งสาม (X, Y และ Z)"],
    [215.5, 286.0, "Step length — The average distance measured between the point where one foot touches the ground and the point where the opposite foot touches the ground (meters). Step_Len = walking distance covered (m.) / no. of steps detected   (1)",
      "ความยาวก้าว (Step length) — ระยะทางเฉลี่ยระหว่างจุดที่เท้าข้างหนึ่งแตะพื้น กับจุดที่เท้าอีกข้างแตะพื้น (เมตร)<br><b>สูตร (1):</b> ความยาวก้าว = ระยะทางที่เดินได้ (ม.) ÷ จำนวนก้าวที่ตรวจพบ"],
    [286.0, 345.5, "Step frequency — The number of steps completed per second for a specific walking distance (steps/s). Step_frq = no. of steps detected / duration of time spent walking (s.)   (2)",
      "ความถี่การก้าว (Step frequency) — จำนวนก้าวต่อวินาทีสำหรับระยะทางเดินที่กำหนด (ก้าว/วินาที)<br><b>สูตร (2):</b> ความถี่ก้าว = จำนวนก้าวที่ตรวจพบ ÷ เวลาที่ใช้เดิน (วินาที)"],
    [345.5, 403.5, "Gait Speed — Time spent walking on a specified walking distance (m/s). Gait_Spd = walking distance covered (m.) / duration of time spent walking (s.)   (3)",
      "ความเร็วการเดิน (Gait speed) — ความเร็วในการเดินบนระยะทางที่กำหนด (เมตร/วินาที)<br><b>สูตร (3):</b> ความเร็ว = ระยะทางที่เดินได้ (ม.) ÷ เวลาที่ใช้เดิน (วินาที)<br><i>หมายเหตุ: ต้นฉบับเขียนคำอธิบายว่า \"Time spent walking\" แต่หน่วย m/s และสูตรคือความเร็ว</i>"],
    [403.5, 478.0, "Root Mean Square Acceleration — The average change in amplitude of acceleration while walking on a specific distance (m/s^2). RMS = Σ_{i=1..n} √(a_x(i)² + a_y(i)² + a_z(i)²) / n   (4)",
      "ความเร่ง RMS (รากที่สองของค่าเฉลี่ยกำลังสอง) — ขนาดเฉลี่ยของความเร่งขณะเดินบนระยะทางที่กำหนด (ม./วินาที²) สะท้อนความแรง/กระฉับกระเฉงของการเคลื่อนไหว<br><b>สูตร (4):</b> RMS = ผลรวมของ √(aₓ² + a_y² + a_z²) ทุกตัวอย่าง ÷ จำนวนตัวอย่าง n"],
    [478.0, 559.0, "Step Regularity — The consistency in steps evaluated by comparing the landing times of the left and right legs for each pair of consecutive steps. [20] Step_Reg = 1 − |T_STEP_R(i) − T_STEP_L(i)| / max(T_STEP_R(i), T_STEP_L(i))   (5), where T_STEP_R and T_STEP_L are the time duration of the right and left steps respectively",
      "ความสม่ำเสมอของก้าว (Step regularity) — ความคงที่ของการก้าว ประเมินโดยเทียบเวลาลงเท้าของขาขวาและขาซ้ายในแต่ละคู่ก้าวที่ต่อเนื่องกัน [20]<br><b>สูตร (5):</b> 1 − |T<sub>R</sub> − T<sub>L</sub>| ÷ max(T<sub>R</sub>, T<sub>L</sub>) โดย T<sub>R</sub>, T<sub>L</sub> คือระยะเวลาของก้าวขวาและก้าวซ้าย<br>ค่า = 1 แปลว่าซ้ายขวาเท่ากันพอดี (เดินสม่ำเสมอ) ยิ่งน้อยยิ่งเดินไม่สม่ำเสมอ"]
  ]},

  /* Fig. 3 pseudocode lines (p.7) */
  fig3: { p: 6, x0: 70, x1: 274, lines: [
    [83.2, 88.9, "1: GLOBAL FDmodel = null;", "ประกาศตัวแปรส่วนกลาง FDmodel (แบบจำลองตรวจจับ) เริ่มต้นเป็นค่าว่าง"],
    [92.2, 97.9, "2: GLOBAL stepTotal = 0;", "ประกาศตัวแปรส่วนกลาง stepTotal (จำนวนก้าวสะสม) เริ่มที่ 0 — นี่คือ 'สถานะ' (state) ที่ต้องจำข้ามเหตุการณ์"],
    [100.8, 108.0, "3: /*The entry point where the algo execution begins*/", "คอมเมนต์: จุดเริ่มต้นการทำงานของอัลกอริทึม"],
    [110.2, 115.6, "4: function INIT( )", "ฟังก์ชัน INIT — ระยะเริ่มต้นระบบ (initialization phase)"],
    [118.8, 124.6, "5: dWin = new distanceWindow(distanceThres: 10);", "สร้างหน้าต่างระยะทาง dWin โดยตั้งเกณฑ์ระยะทาง 10 เมตร"],
    [127.8, 133.6, "6: dWin.set(callbackFunc);", "ผูกฟังก์ชัน callbackFunc ไว้กับหน้าต่าง — จะถูกเรียกเมื่อเดินครบ 10 เมตร"],
    [136.8, 142.9, "7: trainingData = loadDataset();", "โหลดชุดข้อมูลฝึก"],
    [145.8, 151.9, "8: FDmodel = trainFrailtyDetectionModel(trainingData);", "ฝึกแบบจำลองตรวจจับภาวะเปราะบาง (Random Forest) จากชุดข้อมูลฝึก"],
    [154.8, 160.2, "9: end function", "จบฟังก์ชัน INIT"],
    [163.4, 170.6, "10: /*The frailtyDetection() is called when an event is", "คอมเมนต์: ฟังก์ชัน frailtyDetection() จะถูกเรียกเมื่อมีเหตุการณ์..."],
    [172.4, 178.2, "11: added to the inbound queue */", "...ถูกเพิ่มเข้าคิวขาเข้า (inbound queue)"],
    [181.4, 187.2, "12: function FRAILTYDETECTION(input_event)", "ฟังก์ชัน FRAILTYDETECTION รับเหตุการณ์ขาเข้า 1 ชิ้น — ระยะเตรียมข้อมูล (data preparation)"],
    [190.1, 197.3, "13: currentAct = getCurrentActivity(input_event);", "หากิจกรรมปัจจุบัน (เดิน/ยืน/นั่ง/นอน) จากเหตุการณ์ โดยใช้คุณลักษณะ 12 ตัวแรก"],
    [198.7, 204.5, "14: if currentAct is \"walking\" then", "ถ้ากิจกรรมปัจจุบันคือ \"การเดิน\" จึงทำต่อ (ประเมินการเดินเฉพาะตอนเดิน)"],
    [208.1, 214.9, "15: movingAverageFilter(input_event);", "กรองสัญญาณด้วยค่าเฉลี่ยเคลื่อนที่ (MAT, W = 20)"],
    [216.7, 223.9, "16: stepCnt = detectStep(input_event);", "ตรวจจับและนับจำนวนก้าวในเหตุการณ์นี้"],
    [225.7, 231.5, "17: if stepCnt is greater than 0 then", "ถ้าพบก้าวอย่างน้อย 1 ก้าว"],
    [234.7, 241.9, "18: stepTotal = stepTotal + stepCnt;", "บวกจำนวนก้าวเข้ายอดสะสม stepTotal"],
    [243.4, 249.1, "19: end if", "จบเงื่อนไข"],
    [252.4, 258.5, "20: /* put an event into the distance window */", "คอมเมนต์: ใส่เหตุการณ์ลงในหน้าต่างระยะทาง"],
    [261.4, 267.1, "21: dWin.add(input_event);", "เพิ่มเหตุการณ์เข้าหน้าต่างระยะทาง (สะสมระยะทางเดิน)"],
    [270.4, 275.8, "22: end if", "จบเงื่อนไขการเดิน"],
    [279.4, 284.8, "23: end function", "จบฟังก์ชัน FRAILTYDETECTION"],
    [288.0, 295.2, "24: /* The callback() is triggered once the threshold", "คอมเมนต์: callback() จะถูกเรียกทันทีที่ถึงเกณฑ์..."],
    [296.6, 302.4, "25: − 10m distance − is reached. */", "...คือเมื่อเดินครบระยะ 10 เมตร"],
    [305.6, 311.4, "26: function CALLBACKFUNC(event_list)", "ฟังก์ชัน CALLBACKFUNC รับรายการเหตุการณ์ทั้งหมดใน 10 เมตรนั้น — ระยะอนุมาน (inference)"],
    [314.6, 321.1, "27: itm_event = computeGaitFeat(event_list, stepTotal);", "คำนวณคุณลักษณะการเดิน 5 ตัว (ความยาวก้าว ความถี่ก้าว ความเร็ว RMS ความสม่ำเสมอ) ได้เป็นเวกเตอร์คุณลักษณะ itm_event"],
    [323.6, 330.1, "28: [class_id, class_name] = FDmodel.detect(itm_event);", "ให้แบบจำลองทำนายคลาส (YA / HOA / OAM) จากเวกเตอร์คุณลักษณะ"],
    [332.3, 338.0, "29: if class_id is \"OAM\" then", "ถ้าผลทำนายคือ \"OAM\" (ผู้สูงอายุที่มีปัญหาการเคลื่อนไหว = มีภาวะเปราะบาง)"],
    [341.3, 347.4, "30: sendNotificationMessage();", "ส่งข้อความแจ้งเตือนไปยังผู้ดูแลผ่าน MOM"],
    [350.3, 356.0, "31: stepTotal = 0;", "รีเซ็ตจำนวนก้าวสะสมเป็น 0"],
    [359.3, 364.7, "32: end if", "จบเงื่อนไข"],
    [368.3, 373.7, "33: end function", "จบฟังก์ชัน CALLBACKFUNC"]
  ]}
};
