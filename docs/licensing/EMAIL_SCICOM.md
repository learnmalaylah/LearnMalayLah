# DRAFT — not sent. Licensing enquiry to Scicom-intl

**To:** the Scicom-intl contact listed on the Hugging Face organisation page / paper correspondence address
**Subject:** Licensing clarification — Tiny-Malaysian-STT-CTC for a Malay-learning app (browser inference)

Dear Scicom team,

Thank you for releasing Tiny-Malaysian-STT-CTC and for the clear paper (arXiv 2612.02114). I am building LearnMalayLah, a small language-learning app for foreigners learning Malaysian Malay. We are evaluating your model for **on-device, in-browser speech-to-text** in an experimental speaking exercise. The learner's recording never leaves their phone, and we do not host your weights (the browser downloads the pinned file from Hugging Face after the learner opts in). We have not shipped it publicly and will not until licensing is clear.

The model card states Apache-2.0, which we appreciate. Before any public or commercial use we would be grateful for written clarification of a few points about the training data, because the licence of the weights may not cover rights in the data:

1. The paper lists Malaysian Emilia (1,933 h) as a training source. The Hugging Face dataset card is CC BY-NC 4.0. Was audio from Malaysian Emilia (or Emilia) used to train the released weights, and are you comfortable with commercial inference of those weights?
2. The paper states that the Scicom telephony data is private. Can you confirm that the use of this data for the released model was covered by consent or contract, and that the weights are not expected to reproduce personal data?
3. What are the sources and licences of the Malaysian Mandarin, Malaysian Tamil video, Malay dialect and synthetic-voice portions?
4. Which revision(s) correspond to which training mixture? We pin revision `27624c2dd1d2a406a0e82876d34c727f4abad10d`.
5. May apps link to the Hugging Face file (as we do now), and may we later mirror it on our own static hosting with attribution if you approve? How would you like the model and the third-party datasets (IMDA NSC, FLEURS, Common Voice, YODAS) credited?

For transparency: in our own test on 40 FLEURS Malay clips the int8 model scored 16.1% WER in a browser (onnxruntime-web), consistent with your reported numbers. We use it only for plain transcription and clearly tell learners it is not a pronunciation score.

Thank you for your time. A short reply, even "please contact X", would help us a lot.

Kind regards,
[Name], LearnMalayLah
[contact email]
