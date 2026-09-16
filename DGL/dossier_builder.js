// =========================================
// NODE 02: AGENT CREATION LOGIC
// =========================================
import { requestHandlerAssist, supabase } from './app.js';


// STRICT DETERMINISM: Official Need to Know Data Dictionary (Pages 17-18)
const PROFESSION_DATA = {
    anthropologist: {
        name: "Anthropologist or Historian",
        description: "Exploring strange cultures, ancient history, and uncovering forgotten knowledge.",
        bonds: 4,
        mandatory: { "Bureaucracy": 40, "History": 60, "Occult": 40, "Persuade": 40 },
        choices: [
            { id: "anthro_field", title: "Primary Field", count: 1, options: { "Anthropology": 50, "Archeology": 50 } },
            { id: "anthro_lang1", title: "Primary Language", count: 1, options: { "Foreign Language": 50 } },
            { id: "anthro_lang2", title: "Secondary Language", count: 1, options: { "Foreign Language": 30 } },
            { id: "anthro_spec", title: "Professional Specialties (Pick 2)", count: 2, options: { "Anthropology": 40, "Archeology": 40, "HUMINT": 50, "Navigate": 50, "Ride": 50, "Search": 60, "Survival": 50 } }
        ]
    },
    computer_scientist: {
        name: "Computer Scientist or Engineer",
        description: "Tech specialists, hackers, and systems engineers handling electronic intelligence.",
        bonds: 3,
        mandatory: { "Computer Science": 60, "Craft": 30, "Science": 40, "SIGINT": 40 },
        choices: [
            { id: "comp_spec", title: "Professional Specialties (Pick 4)", count: 4, options: { "Accounting": 50, "Bureaucracy": 50, "Craft": 40, "Foreign Language": 40, "Heavy Machinery": 50, "Law": 40, "Science": 40 } }
        ]
    },
    federal_agent: {
        name: "Federal Agent",
        description: "Criminal investigations, cult infiltrations, and federal law enforcement (FBI, DEA).",
        bonds: 3,
        mandatory: { "Alertness": 50, "Bureaucracy": 40, "Criminology": 50, "Drive": 50, "Firearms": 50, "Forensics": 30, "HUMINT": 60, "Law": 30, "Persuade": 50, "Search": 50, "Unarmed Combat": 60 },
        choices: [
            { id: "fed_spec", title: "Federal Specialty", count: 1, options: { "Accounting": 60, "Computer Science": 50, "Foreign Language": 50, "Heavy Weapons": 50, "Pharmacy": 50 } }
        ]
    },
    physician: {
        name: "Physician",
        description: "Dealing with the gory details of human anatomy, trauma, and unnatural biology.",
        bonds: 3,
        mandatory: { "Bureaucracy": 50, "First Aid": 60, "Medicine": 60, "Persuade": 40, "Pharmacy": 50, "Science": 60, "Search": 40 },
        choices: [
            { id: "doc_spec", title: "Medical Specialty (Pick 2)", count: 2, options: { "Forensics": 50, "Psychotherapy": 60, "Science": 50, "Surgery": 50 } }
        ]
    },
    scientist: {
        name: "Scientist",
        description: "Figuring out weird manifestations via rigorous academic and field testing.",
        bonds: 4,
        mandatory: { "Bureaucracy": 40, "Computer Science": 40 },
        choices: [
            { id: "sci_1", title: "Primary Science", count: 1, options: { "Science": 60 } },
            { id: "sci_2", title: "Secondary Science", count: 1, options: { "Science": 50 } },
            { id: "sci_3", title: "Tertiary Science", count: 1, options: { "Science": 50 } },
            { id: "sci_spec", title: "Field Specialties (Pick 3)", count: 3, options: { "Accounting": 50, "Craft": 40, "Foreign Language": 40, "Forensics": 40, "Law": 40, "Pharmacy": 40 } }
        ]
    },
    special_operator: {
        name: "Special Operator",
        description: "Soldiers with extensive combat training, forged in war and heavy tactical engagements.",
        bonds: 2,
        mandatory: { "Alertness": 60, "Athletics": 60, "Demolitions": 40, "Firearms": 60, "Heavy Weapons": 50, "Melee Weapons": 50, "Military Science": 60, "Navigate": 50, "Stealth": 50, "Survival": 50, "Swim": 50, "Unarmed Combat": 60 },
        choices: [] // Special Operators have zero professional choices; their package is rigid.
    }
};

// STRICT DETERMINISM: Core Attribute Definitions for Tooltips
const STAT_DEFINITIONS = {
    STR: "Physical force. Governs melee damage, carrying capacity, and breaking grapples.",
    CON: "Health and hardiness. Governs resistance to poison, disease, and shock.",
    DEX: "Agility and reflexes. Governs initiative, evasion, and fine motor skills.",
    INT: "Cunning, logic, and intuition. Governs idea rolls and puzzle solving.",
    POW: "Willpower and mental stability. Governs Sanity points and resisting unnatural effects.",
    CHA: "Charm, leadership, and social grace. Governs initial Bond scores and persuasion."
};

// STRICT DETERMINISM: Official Delta Green Base Skills (Need to Know RAW)
const BASE_SKILLS = {
    "Accounting": 10, "Alertness": 20, "Anthropology": 0, "Archeology": 0, "Art": 0, 
    "Artillery": 0, "Athletics": 30, "Bureaucracy": 10, "Computer Science": 0, "Craft": 0, 
    "Criminology": 10, "Demolitions": 0, "Disguise": 10, "Dodge": 30, "Drive": 20, 
    "Firearms": 20, "First Aid": 10, "Foreign Language": 0, "Forensics": 0, 
    "Heavy Machinery": 10, "Heavy Weapons": 0, "History": 10, "HUMINT": 10, "Law": 0, 
    "Medicine": 0, "Melee Weapons": 30, "Military Science": 0, "Navigate": 10, "Occult": 10, 
    "Persuade": 20, "Pharmacy": 0, "Pilot": 0, "Psychotherapy": 10, "Ride": 10, 
    "Science": 0, "Search": 20, "SIGINT": 0, "Stealth": 10, "Surgery": 0, "Survival": 10, 
    "Swim": 20, "Unarmed Combat": 40, "Unnatural": 0
};



export class DossierBuilder {
    constructor() {
        this.currentStage = 1;
        this.currentDossier = {
            profId: null,
            profession: null,
            maxBonds: 0,
            portraitBlob: null, // Holds the compiled 250x250 binary image
            stats: { STR: 0, CON: 0, DEX: 0, INT: 0, POW: 0, CHA: 0 },
            derived: { HP: 0, WP: 0, SAN: 0, BP: 0 },
            skills: {}
        };
        this.cropperInstance = null; // Holds the active Cropper.js engine
        this.statNames = ['STR', 'CON', 'DEX', 'INT', 'POW', 'CHA'];
        this.bonusClicksRemaining = 8;
        this.isZoneALocked = false;
        this.renderedProfId = null;

        this.initDOM();
        this.buildStatsGrid();
        this.bindEvents();
    }

    initDOM() {
        // Workspace Init
        this.workspaceStandby = document.getElementById('workspace-standby');
        this.intakeWorkspace = document.getElementById('intake-workspace');
        this.btnInitIntake = document.getElementById('btn-init-intake');
        // Navigation & Core UI
        this.stages = document.querySelectorAll('.cc-stage');
        this.btnPrev = document.getElementById('btn-prev-stage');
        this.btnNext = document.getElementById('btn-next-stage');
        this.btnSubmit = document.getElementById('submit-dossier');

        // Stage 1
        this.portraitUpload = document.getElementById('agent-portrait-upload');
        this.portraitPreview = document.getElementById('portrait-preview'); // Binds the new image box
        this.cropperModal = document.getElementById('cropper-modal');
        this.cropperImage = document.getElementById('cropper-image');
        this.btnCropConfirm = document.getElementById('btn-crop-confirm');
        
        // Biographical Form Inputs
        this.bioName = document.getElementById('agent-real-name');
        this.bioCodeName = document.getElementById('agent-code-name');
        this.bioEmployer = document.getElementById('agent-employer');
        this.bioAge = document.getElementById('agent-age');
        this.bioSex = document.getElementById('agent-sex');

        this.profSelect = document.getElementById('prof-select');
        
        this.profPanel = document.getElementById('prof-details-panel');
        this.profDesc = document.getElementById('prof-desc');
        this.profBonds = document.getElementById('prof-bonds');
        this.profSkills = document.getElementById('prof-skills');

        // Stage 2
        this.coreStatsGrid = document.getElementById('core-stats-grid');
        this.arrayRadios = document.querySelectorAll('.stat-arrays input[type="radio"]');
        this.btnRoll3D6 = document.getElementById('btn-roll-3d6');
        this.derivedUI = {
            HP: document.getElementById('derived-hp'),
            WP: document.getElementById('derived-wp'),
            SAN: document.getElementById('derived-san'),
            BP: document.getElementById('derived-bp')
        };

        // Stage 3
        this.zoneAContainer = document.getElementById('zone-a-container');
        this.zoneAChoices = document.getElementById('zone-a-choices');
        this.btnLockZoneA = document.getElementById('btn-lock-zone-a');
        this.zoneBContainer = document.getElementById('zone-b-container');
        this.zoneBSkills = document.getElementById('zone-b-skills');
        this.bonusCounterUI = document.getElementById('bonus-counter');

        // Stage 4
        this.bondsContainer = document.getElementById('bonds-container');
    }

    buildStatsGrid() {
        this.coreStatsGrid.innerHTML = ''; 
        this.statNames.forEach(stat => {
            const box = document.createElement('div');
            box.className = 'stat-box';
            box.innerHTML = `
                <label style="cursor: help;" data-tooltip="${STAT_DEFINITIONS[stat]}">${stat}</label>
                <input type="number" id="stat-${stat}" data-stat="${stat}" class="sys-input stat-input" min="3" max="18" value="0">
            `;
            this.coreStatsGrid.appendChild(box);
        });
        this.statInputs = document.querySelectorAll('.stat-input');
    }

    bindEvents() {
        // Workspace Init
        if (this.btnInitIntake) {
            this.btnInitIntake.addEventListener('click', () => {
                this.workspaceStandby.style.display = 'none';
                this.intakeWorkspace.style.display = 'block';
            });
        }
        // Navigation Listeners
        if (this.btnNext) this.btnNext.addEventListener('click', () => this.navigate(1));
        if (this.btnPrev) this.btnPrev.addEventListener('click', () => this.navigate(-1));

        // Stage 1
        if (this.portraitUpload) this.portraitUpload.addEventListener('change', (e) => this.handleImageSelect(e));
        if (this.btnCropConfirm) this.btnCropConfirm.addEventListener('click', () => this.confirmCrop());
        if (this.btnSubmit) this.btnSubmit.addEventListener('click', () => this.commitDossier());
        
        if (this.profSelect) this.profSelect.addEventListener('change', (e) => this.handleProfessionSelect(e));
        if (this.bioSex) this.bioSex.addEventListener('change', (e) => this.handleSexChange(e));
        // Stage 2
        this.arrayRadios.forEach(radio => radio.addEventListener('change', (e) => this.handleArraySelection(e.target.value)));
        if (this.btnRoll3D6) this.btnRoll3D6.addEventListener('click', () => this.handleStochasticRoll());
        
        this.statInputs.forEach(input => {
            input.addEventListener('input', (e) => {
                const stat = e.target.getAttribute('data-stat');
                let val = parseInt(e.target.value) || 0;
                if (val > 18) val = 18;
                if (val < 0) val = 0; 
                e.target.value = val;
                this.currentDossier.stats[stat] = val;
                this.calculateDerivedStats();
            });
        });

        // Stage 3: Lock Prerequisites
        if (this.btnLockZoneA) {
            this.btnLockZoneA.addEventListener('click', () => this.lockZoneA());
        }


        // Stage 4: Event Delegation for dynamic AI Handler Buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('handler-btn')) {
                this.handleAIAssist(e.target);
            }
        });
    }

    /* -----------------------------------------
       NAVIGATION STATE MACHINE
    ----------------------------------------- */
    navigate(step) {
        // Enforce Rules: Must select a profession to pass Stage 1
        if (step === 1 && this.currentStage === 1 && !this.currentDossier.profession) {
            console.warn("[SYSTEM] ACCESS DENIED: Profession template required.");
            this.profSelect.style.borderColor = 'var(--danger)';
            return;
        }
        this.profSelect.style.borderColor = 'rgba(57, 255, 20, 0.3)'; // Reset

        const newStage = this.currentStage + step;
        if (newStage < 1 || newStage > 4) return;

        // Toggle visibility via DOM classes
        document.querySelector(`.cc-stage[data-stage="${this.currentStage}"]`).classList.remove('active');
        this.currentStage = newStage;
        document.querySelector(`.cc-stage[data-stage="${this.currentStage}"]`).classList.add('active');

        // Trigger Zone A generation if entering Stage 3, BUT only if the profession changed
        if (this.currentStage === 3 && this.renderedProfId !== this.currentDossier.profId) {
            this.generateZoneA();
            this.renderedProfId = this.currentDossier.profId; // Mark as rendered
            this.isZoneALocked = false;
            
            // Ensure Zone B is hidden and the lock button is reset
            if (this.zoneBContainer) this.zoneBContainer.style.display = 'none';
            if (this.btnLockZoneA) {
                this.btnLockZoneA.innerText = '[ CONFIRM PREREQUISITES TO UNLOCK BONUS SKILLS ]';
                this.btnLockZoneA.style.borderColor = 'var(--accent)';
                this.btnLockZoneA.style.color = 'var(--accent)';
                this.btnLockZoneA.disabled = false;
            }
        }


        // Toggle Button States
        this.btnPrev.style.display = (this.currentStage === 1) ? 'none' : 'block';
        
        if (this.currentStage === 4) {
            this.btnNext.style.display = 'none';
            this.btnSubmit.style.display = 'block';
            this.btnSubmit.classList.remove('disabled'); 
            this.generateBondsUI(); // Dynamically construct Phase 4 UI
        } else {
            this.btnNext.style.display = 'block';
            this.btnSubmit.style.display = 'none';
        }
    }

    /* -----------------------------------------
       OPERATIONAL LOGIC
    ----------------------------------------- */
    handleProfessionSelect(e) {
        const selectedId = e.target.value;
        const profData = PROFESSION_DATA[selectedId];
        if (!profData) return;

        this.currentDossier.profId = selectedId;
        this.currentDossier.profession = profData.name;
        this.currentDossier.maxBonds = profData.bonds;

        this.profDesc.innerText = `// PROFILE: ${profData.description}`;
        this.profBonds.innerText = `[ MAX BONDS AUTHORIZED: ${profData.bonds} ]`;
        this.profSkills.innerText = `BASE SKILL PACKAGE: ${profData.skills}`;
        this.profPanel.style.display = 'block';
    }

    handleArraySelection(arrayString) {
        const values = arrayString.split(',').map(Number);
        this.applyStatsToGrid(values);
    }

    handleStochasticRoll() {
        this.arrayRadios.forEach(r => r.checked = false);
        const roll3d6 = () => Math.floor(Math.random() * 6 + 1) + Math.floor(Math.random() * 6 + 1) + Math.floor(Math.random() * 6 + 1);
        const randomStats = this.statNames.map(() => roll3d6());
        this.applyStatsToGrid(randomStats);
    }

    applyStatsToGrid(values) {
        this.statNames.forEach((stat, index) => {
            this.currentDossier.stats[stat] = values[index];
            document.getElementById(`stat-${stat}`).value = values[index];
        });
        this.calculateDerivedStats();
    }

    calculateDerivedStats() {
        const { STR, CON, POW } = this.currentDossier.stats;
        if (STR > 0 && CON > 0 && POW > 0) {
            this.currentDossier.derived.HP = Math.ceil((STR + CON) / 2);
            this.currentDossier.derived.WP = POW;
            this.currentDossier.derived.SAN = POW * 5;
            this.currentDossier.derived.BP = this.currentDossier.derived.SAN - POW;

            this.derivedUI.HP.innerText = this.currentDossier.derived.HP;
            this.derivedUI.WP.innerText = this.currentDossier.derived.WP;
            this.derivedUI.SAN.innerText = this.currentDossier.derived.SAN;
            this.derivedUI.BP.innerText = this.currentDossier.derived.BP;
        }
    }


    generateZoneA() {
        this.zoneAChoices.innerHTML = ''; // Sanitize container
        const profData = PROFESSION_DATA[this.currentDossier.profId];
        
        if (!profData || !profData.choices || profData.choices.length === 0) {
            this.zoneAChoices.innerHTML = '<p class="sub-text" style="color:var(--accent);">No professional prerequisites required. Operational package locked.</p>';
            return;
        }

        this.zoneAChoices.innerHTML = '<label style="color: var(--danger); margin-bottom: 10px; display:block;">PROFESSIONAL PREREQUISITES (MUST BE RESOLVED)</label>';

        // Loop through the strict JSON choices
        profData.choices.forEach((choiceObj) => {
            for (let i = 0; i < choiceObj.count; i++) {
                const wrapper = document.createElement('div');
                wrapper.className = 'form-group';
                wrapper.style.marginBottom = '15px';
                
                // UX UPGRADE: Horizontal Flex Container
                const inputContainer = document.createElement('div');
                inputContainer.style.display = 'flex';
                inputContainer.style.gap = '10px';
                inputContainer.style.width = '100%';

                const select = document.createElement('select');
                select.className = 'sys-input prof-choice-select';
                select.style.flex = '1'; // Takes up available space
                select.innerHTML = `<option value="" disabled selected>[ ${choiceObj.title} ${i+1}/${choiceObj.count} ]</option>`;
                
                Object.entries(choiceObj.options).forEach(([skillName, value]) => {
                    select.innerHTML += `<option value="${skillName}" data-val="${value}">${skillName} (${value}%)</option>`;
                });

                // Modular Skill Text Input (Hidden by default)
                const modularInput = document.createElement('input');
                modularInput.type = 'text';
                modularInput.className = 'sys-input modular-input';
                modularInput.style.display = 'none';
                modularInput.style.flex = '1'; // Takes up the other half of the space when visible
                modularInput.style.borderColor = 'var(--accent)';

                // UX: Dynamically show tooltips/examples for Modular Skills
                select.addEventListener('change', (e) => {
                    const selectedSkill = e.target.value;
                    const modularPlaceholders = {
                        "Foreign Language": "e.g., Arabic, Russian, Mandarin...",
                        "Science": "e.g., Chemistry, Physics, Botany...",
                        "Craft": "e.g., Locksmith, Microelectronics, Plumbing...",
                        "Art": "e.g., Painting, Forgery, Writing...",
                        "Pilot": "e.g., Drone, Helicopter, Small Jet..."
                    };

                    if (modularPlaceholders[selectedSkill]) {
                        modularInput.placeholder = modularPlaceholders[selectedSkill];
                        modularInput.style.display = 'block';
                    } else {
                        modularInput.style.display = 'none';
                        modularInput.value = '';
                    }
                });

                // Append to the flex container, then to the wrapper
                inputContainer.appendChild(select);
                inputContainer.appendChild(modularInput);
                wrapper.appendChild(inputContainer);
                this.zoneAChoices.appendChild(wrapper);
            }
        });
    }

    lockZoneA() {
        const selects = this.zoneAChoices.querySelectorAll('.prof-choice-select');
        const inputs = this.zoneAChoices.querySelectorAll('.modular-input');
        let isValid = true;
        let chosenSkillsList = [];
        let processedChoices = {};
        const profData = PROFESSION_DATA[this.currentDossier.profId];

        // 1. Validation Loop
        if (profData && profData.choices && profData.choices.length > 0) {
            for (let i = 0; i < selects.length; i++) {
                const select = selects[i];
                const input = inputs[i];
                const baseSkillName = select.value;

                select.style.borderColor = 'rgba(57, 255, 20, 0.3)';
                if (input) input.style.borderColor = 'var(--accent)';

                if (!baseSkillName) {
                    select.style.borderColor = 'var(--danger)';
                    isValid = false;
                    continue;
                }

                const optionElem = select.options[select.selectedIndex];
                const skillVal = parseInt(optionElem.getAttribute('data-val'));
                let finalName = baseSkillName;

                // Validate Modular Text Input
                if (input && input.style.display !== 'none') {
                    if (!input.value.trim()) {
                        input.style.borderColor = 'var(--danger)';
                        isValid = false;
                        continue;
                    }
                    finalName = `${baseSkillName} (${input.value.trim()})`; // e.g. Foreign Language (Arabic)
                }

                // Check for identical duplicates
                if (chosenSkillsList.includes(finalName)) {
                    select.style.borderColor = 'var(--danger)';
                    console.warn(`[SYSTEM] Duplicate choice: ${finalName}.`);
                    isValid = false;
                    continue;
                }
                
                // Check if they are trying to pick a skill they already get for free
                if (profData.mandatory && profData.mandatory[finalName]) {
                    select.style.borderColor = 'var(--danger)';
                    console.warn(`[SYSTEM] Agent already possesses ${finalName} via mandatory package.`);
                    isValid = false;
                    continue;
                }

                chosenSkillsList.push(finalName);
                processedChoices[finalName] = skillVal;
            }
        }

        if (!isValid) return; // Halt execution if rules violated

        // 2. Lock UI
        this.zoneAChoices.querySelectorAll('select, input').forEach(el => el.disabled = true);
        this.btnLockZoneA.innerText = '[ PREREQUISITES LOCKED ]';
        this.btnLockZoneA.style.borderColor = 'var(--text-dim)';
        this.btnLockZoneA.style.color = 'var(--text-dim)';
        this.btnLockZoneA.disabled = true;

        // 3. Compile Data & Unlock Zone B
        this.compileMasterSkills(processedChoices);
        this.zoneBContainer.style.display = 'block';
        this.generateZoneB();
    }

    compileMasterSkills(processedChoices) {
        this.currentDossier.skills = {};
        const profData = PROFESSION_DATA[this.currentDossier.profId];
        const mandatory = profData.mandatory || {};

        // Pass 1: Standard Base Skills
        Object.entries(BASE_SKILLS).forEach(([skill, baseVal]) => {
            let profOverride = 0;
            if (mandatory[skill]) profOverride = mandatory[skill];
            if (processedChoices[skill]) profOverride = processedChoices[skill];

            this.currentDossier.skills[skill] = {
                base: baseVal,
                profession: profOverride,
                bonus: 0,
                total: profOverride > baseVal ? profOverride : baseVal 
            };
        });

        // Pass 2: Modular Skills (Like Science or Foreign Language) which don't exist directly in BASE_SKILLS
        const compileModular = (skillObj) => {
            Object.entries(skillObj).forEach(([skill, val]) => {
                if (!this.currentDossier.skills[skill]) {
                    this.currentDossier.skills[skill] = { base: 0, profession: val, bonus: 0, total: val };
                }
            });
        };
        compileModular(mandatory);
        compileModular(processedChoices);
    }

    generateZoneB() {
        this.zoneBSkills.innerHTML = '';
        this.bonusClicksRemaining = 8;
        this.bonusCounterUI.innerText = this.bonusClicksRemaining;

        // Inject 3-Column Grid CSS directly into the container
        this.zoneBSkills.style.display = 'grid';
        this.zoneBSkills.style.gridTemplateColumns = 'repeat(3, 1fr)';
        this.zoneBSkills.style.gap = '10px';
        this.zoneBSkills.style.paddingTop = '10px';

        // Sort skills alphabetically for the UI
        const sortedSkills = Object.keys(this.currentDossier.skills).sort();

        sortedSkills.forEach(skillName => {
            const skillData = this.currentDossier.skills[skillName];
            
            const row = document.createElement('div');
            row.style.display = 'flex';
            row.style.justifyContent = 'space-between';
            row.style.alignItems = 'center';
            row.style.padding = '5px 8px';
            row.style.background = 'rgba(0, 15, 5, 0.4)';
            row.style.border = '1px solid rgba(57, 255, 20, 0.2)';

            const label = document.createElement('span');
            label.innerText = `${skillName}: ${skillData.total}%`;
            label.style.cursor = 'help';
            label.style.color = 'var(--text-main)';
            label.style.fontSize = '0.85rem';
            
            // The Tooltip Magic
            const updateTooltip = () => {
                label.setAttribute('data-tooltip', `[ CALCULATION: ${skillData.base}% Base + ${skillData.profession}% Profession + ${skillData.bonus}% Bonus = ${skillData.total}% Total ]`);
            };
            updateTooltip();

            // UI: Button Container
            const btnContainer = document.createElement('div');
            btnContainer.style.display = 'flex';
            btnContainer.style.gap = '5px';

            // UI: Revert Button [-20%]
            const btnRevert = document.createElement('button');
            btnRevert.className = 'sys-btn handler-btn';
            btnRevert.innerText = '[ -20% ]';
            btnRevert.style.padding = '2px 8px';
            btnRevert.style.color = 'var(--danger)';
            btnRevert.style.borderColor = 'var(--danger)';
            btnRevert.style.display = skillData.bonus > 0 ? 'block' : 'none';

            // UI: Add Button [+20%]
            const btnAdd = document.createElement('button');
            btnAdd.className = 'sys-btn handler-btn add-btn';
            btnAdd.innerText = '[ +20% ]';
            btnAdd.style.padding = '2px 8px';
            btnAdd.disabled = skillData.total >= 80;

            // LOGIC: Addition
            btnAdd.addEventListener('click', () => {
                if (this.bonusClicksRemaining > 0 && skillData.total < 80) {
                    this.bonusClicksRemaining--;
                    this.bonusCounterUI.innerText = this.bonusClicksRemaining;
                    
                    skillData.bonus += 20;
                    skillData.total += 20;
                    
                    label.innerText = `${skillName}: ${skillData.total}%`;
                    label.style.color = 'var(--accent)'; 
                    updateTooltip();
                    
                    btnRevert.style.display = 'block'; // Reveal revert button
                    
                    if (skillData.total >= 80) btnAdd.disabled = true;
                    
                    // If out of points, disable all addition buttons globally
                    if (this.bonusClicksRemaining === 0) {
                        this.zoneBSkills.querySelectorAll('.add-btn').forEach(b => b.disabled = true);
                    }
                }
            });

            // LOGIC: Reversion
            btnRevert.addEventListener('click', () => {
                if (skillData.bonus > 0) {
                    const wasZero = this.bonusClicksRemaining === 0;
                    
                    this.bonusClicksRemaining++;
                    this.bonusCounterUI.innerText = this.bonusClicksRemaining;
                    
                    skillData.bonus -= 20;
                    skillData.total -= 20;
                    
                    label.innerText = `${skillName}: ${skillData.total}%`;
                    updateTooltip();
                    
                    if (skillData.bonus === 0) {
                        btnRevert.style.display = 'none'; // Hide if no bonus left
                        label.style.color = 'var(--text-main)'; // Restore standard color
                    }
                    
                    btnAdd.disabled = false; // Re-enable its own add button
                    
                    // If we freed up a point from 0, unlock all viable +20% buttons board-wide
                    if (wasZero) {
                        this.zoneBSkills.querySelectorAll('.add-btn').forEach(b => {
                            // Only re-enable if that specific skill isn't already capped at 80%
                            const associatedTotal = parseInt(b.parentElement.previousSibling.innerText.split(': ')[1]);
                            if (associatedTotal < 80) b.disabled = false;
                        });
                    }
                }
            });

            btnContainer.appendChild(btnRevert);
            btnContainer.appendChild(btnAdd);

            row.appendChild(label);
            row.appendChild(btnContainer);
            this.zoneBSkills.appendChild(row);
        });
    }

    /* -----------------------------------------
       BIOMETRIC EXTRACTION (CROPPER)
    ----------------------------------------- */
    handleSexChange(e) {
        // Only swap the preview image if the user HAS NOT uploaded a custom portrait
        if (!this.currentDossier.portraitBlob) {
            const isFemale = e.target.value === 'Female';
            this.portraitPreview.src = isFemale 
                ? 'https://nltzapfwhuidmjlnjwgy.supabase.co/storage/v1/object/public/xdgl/xdgl_characters_portraits/default_female.jpg'
                : 'https://nltzapfwhuidmjlnjwgy.supabase.co/storage/v1/object/public/xdgl/xdgl_characters_portraits/default_male.jpg';
        }
    }

    handleImageSelect(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Initialize a FileReader to load the local binary into the DOM
        const reader = new FileReader();
        reader.onload = (event) => {
            this.cropperImage.src = event.target.result;
            this.cropperModal.style.display = 'flex';

            // Destroy previous instance if it exists to prevent memory leaks
            if (this.cropperInstance) this.cropperInstance.destroy();

            // Initialize strict 1:1 aspect ratio framing
            this.cropperInstance = new window.Cropper(this.cropperImage, {
                aspectRatio: 1,
                viewMode: 1,
                background: false,
                autoCropArea: 1
            });
        };
        reader.readAsDataURL(file);
    }

    confirmCrop() {
        if (!this.cropperInstance) return;
        
        // Extract the exact 250x250 HTML5 Canvas
        const canvas = this.cropperInstance.getCroppedCanvas({
            width: 250,
            height: 250
        });

        // Convert Canvas to JPEG Blob for efficient storage uplink
        canvas.toBlob((blob) => {
            this.currentDossier.portraitBlob = blob;
            this.portraitPreview.src = URL.createObjectURL(blob); // VISUALLY UPDATE THE UI WITH THE CROP
            this.cropperModal.style.display = 'none';
            this.cropperInstance.destroy();
            this.cropperInstance = null;
            
            // Visual UX Feedback
            this.portraitUpload.style.borderColor = 'var(--accent)';
            this.portraitUpload.style.color = 'var(--accent)';
            console.log("[SYSTEM] Biometric signature captured and compressed.");
        }, 'image/jpeg', 0.85);
    }

    /* -----------------------------------------
       DATABASE UPLINK (PAYLOAD COMPILER)
    ----------------------------------------- */
    async commitDossier() {
        // 1. UI Lockdown
        const originalText = this.btnSubmit.innerText;
        this.btnSubmit.innerText = '[ TRANSMITTING TO MAJESTIC... ]';
        this.btnSubmit.classList.add('blink');
        this.btnSubmit.disabled = true;

        try {
            let avatarUrl = null;

            // 2. Storage Bucket Uplink (If portrait exists)
            if (this.currentDossier.portraitBlob) {
                const fileName = `agent_${Date.now()}.jpg`;
                const filePath = `xdgl_characters_portraits/${fileName}`; // Set folder path here
                
                // Upload to the root 'xdgl' bucket using the folder path
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('xdgl') 
                    .upload(filePath, this.currentDossier.portraitBlob, { contentType: 'image/jpeg' });

                if (uploadError) throw uploadError;

                const { data: urlData } = supabase.storage
                    .from('xdgl')
                    .getPublicUrl(filePath);
                    
                avatarUrl = urlData.publicUrl;
            } else {
                // Determine default avatar based on selected sex if no custom blob was uploaded
                avatarUrl = this.bioSex.value === 'Female' 
                    ? 'https://nltzapfwhuidmjlnjwgy.supabase.co/storage/v1/object/public/xdgl/xdgl_characters_portraits/default_female.jpg'
                    : 'https://nltzapfwhuidmjlnjwgy.supabase.co/storage/v1/object/public/xdgl/xdgl_characters_portraits/default_male.jpg';
            }

            // 3. Compile the JSONB Biographical Payload
            const personalData = {
                name: this.bioName.value.trim() || "UNKNOWN",
                alias: this.bioCodeName.value.trim() || "NO ALIAS",
                employer: this.bioEmployer.value.trim() || "UNDEFINED",
                age: this.bioAge.value.trim() || "REDACTED",
                sex: this.bioSex.value || "U"
            };

            // 4. Construct the Canonical Row Payload
            const payload = {
                avatar_url: avatarUrl,
                personal_data: personalData,
                profession_id: this.currentDossier.profId,
                stats: this.currentDossier.stats,
                derived_stats: this.currentDossier.derived,
                skills: this.currentDossier.skills
            };

            // 5. Execute Relational Insert
            const { error: dbError } = await supabase
                .from('XDGL_agents')
                .insert([payload]);

            if (dbError) throw dbError;

            // 6. Triumphant Resolution
            this.btnSubmit.innerText = '[ DOSSIER COMMITTED ]';
            this.btnSubmit.classList.remove('blink');
            this.btnSubmit.style.borderColor = 'var(--accent)';
            this.btnSubmit.style.color = 'var(--bg-color)';
            this.btnSubmit.style.background = 'var(--accent)';
            
            console.log("[SYSTEM] Agent successfully injected into Node 01 Timeline.");

        } catch (error) {
            console.error("[SYSTEM ERROR] Database rejection:", error.message);
            this.btnSubmit.innerText = '[ UPLINK FAILED - RETRY ]';
            this.btnSubmit.classList.remove('blink');
            this.btnSubmit.style.borderColor = 'var(--danger)';
            this.btnSubmit.style.color = 'var(--danger)';
            this.btnSubmit.disabled = false;
        }
    }

    /* -----------------------------------------
       STAGE 4: DYNAMIC UI & AI UPLINK
    ----------------------------------------- */
    generateBondsUI() {
        this.bondsContainer.innerHTML = ''; // Sanitize container

        const bondCount = this.currentDossier.maxBonds;
        const chaStat = this.currentDossier.stats.CHA;

        if (bondCount === 0) {
            this.bondsContainer.innerHTML = '<p class="sub-text">No bonds authorized for this template.</p>';
            return;
        }

        for (let i = 1; i <= bondCount; i++) {
            const bondDiv = document.createElement('div');
            bondDiv.style.marginBottom = '15px';
            bondDiv.innerHTML = `
                <label style="color:var(--text-dim);">BOND 0${i} (SCORE: <span style="color:var(--accent);">${chaStat}</span>)</label>
                <textarea id="draft-bond-${i}" class="sys-input text-area full-width" rows="2" placeholder="Example: My ex-wife..."></textarea>
                <button class="sys-btn handler-btn full-width" style="margin-top: 5px;" data-target="draft-bond-${i}" data-type="BOND" data-tooltip="Transmit draft to Program Handler for clinical psychological formatting.">[ LET THE HANDLER HELP ]</button>
            `;
            this.bondsContainer.appendChild(bondDiv);
        }
    }

    async handleAIAssist(button) {
        const targetId = button.getAttribute('data-target');
        const contextType = button.getAttribute('data-type');
        const targetInput = document.getElementById(targetId);

        if (!targetInput || !targetInput.value.trim()) return;

        // 1. Lock the UI state (Prevent race conditions)
        const originalText = button.innerText;
        button.innerText = '[ HANDLER ASSESSING... ]';
        button.classList.add('blink');
        button.disabled = true;
        targetInput.disabled = true;

        // 2. Transmit to app.js Cognitive Filter
        const processedText = await requestHandlerAssist(contextType, targetInput.value);

        // 3. Resolve and Unlock UI
        targetInput.value = processedText;
        button.innerText = originalText;
        button.classList.remove('blink');
        button.disabled = false;
        targetInput.disabled = false;
    }
}