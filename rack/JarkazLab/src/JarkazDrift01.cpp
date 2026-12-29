// JARKAZ DRIFT 01 fuer VCV Rack 2
//
// Diese Datei uebersetzt zwischen Rack und Klangkern:
//   Regler, Buchsen (Volt)  ->  Zahlen  ->  jarkaz::Drift01  ->  Volt
// Der Klang steht in kern/include/jarkaz/drift01.hpp, dieselbe Datei wie auf dem Seed3.
//
// SPDX-License-Identifier: GPL-3.0-or-later
#include "plugin.hpp"
#include <jarkaz/drift01.hpp>

using jarkaz::Drift01;

// Zeigt im Tooltip den musikalischen Wert statt der Reglerstellung 0..1.
struct ReglerQuantity : ParamQuantity {
	int parameter = 0;
	float getDisplayValue() override {
		return Drift01::AusRegler(parameter, getValue());
	}
	void setDisplayValue(float wert) override {
		setValue(Drift01::ZuRegler(parameter, wert));
	}
};

struct JarkazDrift01 : Module {
	enum ParamId { ENUMS(REGLER_PARAM, 8), TON_PARAM, ENUMS(OSZ_PARAM, 3), OKTAVE_PARAM, PARAMS_LEN };
	enum InputId { VOCT_INPUT, GATE_INPUT, FILTER_INPUT, INPUTS_LEN };
	enum OutputId { DRIFT_OUTPUT, AUDIO_OUTPUT, OUTPUTS_LEN };
	enum LightId { TON_LIGHT, ENUMS(OSZ_LIGHT, 3), LIGHTS_LEN };

	// Gleiche Belegung wie VR1 bis VR8 auf dem Seed3.
	static int belegung(int i) {
		static const int b[8] = {
			Drift01::GRUNDTON, Drift01::LAUTSTAERKE, Drift01::VERSTIMMUNG, Drift01::FARBE,
			Drift01::DRIFT_TIEFE, Drift01::DRIFT_TEMPO, Drift01::FILTER, Drift01::RESONANZ};
		return b[i];
	}

	Drift01 drift;
	dsp::SchmittTrigger gate;
	dsp::ClockDivider lichtTeiler;

	JarkazDrift01() {
		config(PARAMS_LEN, INPUTS_LEN, OUTPUTS_LEN, LIGHTS_LEN);
		for (int i = 0; i < 8; i++) {
			const jarkaz::ParameterInfo& info = Drift01::Info(belegung(i));
			std::string einheit = info.einheit[0] ? std::string(" ") + info.einheit : "";
			configParam<ReglerQuantity>(REGLER_PARAM + i, 0.f, 1.f, Drift01::ZuRegler(belegung(i), info.start), info.name, einheit)->parameter = belegung(i);
		}
		configSwitch(TON_PARAM, 0.f, 1.f, 0.f, "Ton", {"aus", "an"});
		for (int i = 0; i < 3; i++)
			configSwitch(OSZ_PARAM + i, 0.f, 1.f, 1.f, string::f("Oszillator %d", i + 1), {"aus", "an"});
		configSwitch(OKTAVE_PARAM, -1.f, 1.f, 0.f, "Oktave", {"-1", "0", "+1"});
		configInput(VOCT_INPUT, "1 V/Oktave");
		configInput(GATE_INPUT, "Gate");
		configInput(FILTER_INPUT, "Filter, 1 V/Oktave");
		configOutput(DRIFT_OUTPUT, "Drift, -5 bis +5 V");
		configOutput(AUDIO_OUTPUT, "Audio");
		lichtTeiler.setDivision(256);
		drift.Init(48000.f);
	}

	// Rack meldet hier jede neue Abtastrate, auch beim Hinzufuegen des Moduls.
	void onSampleRateChange(const SampleRateChangeEvent& e) override {
		drift.SetAbtastrate(e.sampleRate);
	}

	// Rechtsklick > Initialize: Regler auf Startwerte, Klangkern auf Anfang.
	void onReset(const ResetEvent& e) override {
		Module::onReset(e);
		drift.AufStartwerte();
		drift.Neustart();
		gate.reset();
	}

	void process(const ProcessArgs& args) override {
		for (int i = 0; i < 8; i++)
			drift.SetParameter(belegung(i), Drift01::AusRegler(belegung(i), params[REGLER_PARAM + i].getValue()));
		for (int i = 0; i < 3; i++) {
			int p = Drift01::PEGEL1 + i;
			drift.SetParameter(p, params[OSZ_PARAM + i].getValue() > 0.5f ? Drift01::Info(p).start : 0.f);
		}
		if (inputs[FILTER_INPUT].isConnected()) {
			float hz = drift.GetParameter(Drift01::FILTER) * std::exp2(clamp(inputs[FILTER_INPUT].getVoltage(), -10.f, 10.f));
			drift.SetParameter(Drift01::FILTER, hz);
		}
		// 0 V am Eingang laesst den Regler unveraendert, +1 V ist eine Oktave hoeher.
		drift.SetTonhoehe(params[OKTAVE_PARAM].getValue() + inputs[VOCT_INPUT].getVoltage());

		gate.process(inputs[GATE_INPUT].getVoltage(), 0.1f, 1.f);
		drift.SetAn(params[TON_PARAM].getValue() > 0.5f || gate.isHigh());

		// Klangkern -1..+1 wird zu -5..+5 V, dem ueblichen Audiopegel in Rack.
		outputs[AUDIO_OUTPUT].setVoltage(5.f * drift.Process());
		outputs[DRIFT_OUTPUT].setVoltage(5.f * drift.DriftWert());

		if (lichtTeiler.process()) {
			lights[TON_LIGHT].setBrightness(drift.GetAn() ? 1.f : 0.f);
			for (int i = 0; i < 3; i++)
				lights[OSZ_LIGHT + i].setBrightness(params[OSZ_PARAM + i].getValue());
		}
	}

	// Regler speichert Rack selbst. Die Version hilft, falls sich der Klangkern spaeter aendert.
	json_t* dataToJson() override {
		json_t* wurzel = json_object();
		json_object_set_new(wurzel, "klangkern", json_integer(1));
		return wurzel;
	}
};

struct JarkazDrift01Widget : ModuleWidget {
	JarkazDrift01Widget(JarkazDrift01* module) {
		setModule(module);
		setPanel(createPanel(asset::plugin(pluginInstance, "res/JarkazDrift01.svg")));
		addChild(createWidget<ScrewSilver>(Vec(RACK_GRID_WIDTH, 0)));
		addChild(createWidget<ScrewSilver>(Vec(box.size.x - 2 * RACK_GRID_WIDTH, 0)));
		addChild(createWidget<ScrewSilver>(Vec(RACK_GRID_WIDTH, RACK_GRID_HEIGHT - RACK_GRID_WIDTH)));
		addChild(createWidget<ScrewSilver>(Vec(box.size.x - 2 * RACK_GRID_WIDTH, RACK_GRID_HEIGHT - RACK_GRID_WIDTH)));

		// Positionen in Millimetern, identisch mit werkzeuge/frontplatte.py
		static const float X[4] = {11.64f, 30.97f, 50.31f, 69.64f};
		for (int i = 0; i < 8; i++)
			addParam(createParamCentered<RoundBlackKnob>(mm2px(Vec(X[i % 4], i < 4 ? 34.f : 57.f)), module, JarkazDrift01::REGLER_PARAM + i));
		for (int i = 0; i < 4; i++)
			addParam(createLightParamCentered<VCVLightLatch<MediumSimpleLight<YellowLight>>>(mm2px(Vec(9.6f + 12.4f * i, 82.f)), module, JarkazDrift01::TON_PARAM + i, JarkazDrift01::TON_LIGHT + i));
		addParam(createParamCentered<CKSSThree>(mm2px(Vec(69.64f, 82.f)), module, JarkazDrift01::OKTAVE_PARAM));
		for (int i = 0; i < 3; i++)
			addInput(createInputCentered<PJ301MPort>(mm2px(Vec(9.6f + 14.f * i, 108.f)), module, i));
		addOutput(createOutputCentered<PJ301MPort>(mm2px(Vec(56.f, 108.f)), module, JarkazDrift01::DRIFT_OUTPUT));
		addOutput(createOutputCentered<PJ301MPort>(mm2px(Vec(70.f, 108.f)), module, JarkazDrift01::AUDIO_OUTPUT));
	}
};

Model* modelJarkazDrift01 = createModel<JarkazDrift01, JarkazDrift01Widget>("JarkazDrift01");
