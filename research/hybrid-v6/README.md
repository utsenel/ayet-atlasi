# V6-H Hibrit Tarama ve Bölüm B Kuyruk Hattı

Bu dizin, [MEANING_METHOD_HYBRID_V6.md](../../docs/MEANING_METHOD_HYBRID_V6.md) sözleşmesinin 6 anti-gürültü katmanıyla güçlendirilmiş **Bölüm A (Colab GPU Tarama)** ve **Bölüm B (Antigravity Editoryal & Ontolojik İnceleme)** iş akışını uygular.

## Dosyalar

- `normalize.py`: Değişmez `data/corpus.json` SHA-256 doğrulaması, yalnız arama görünümünde dışsal besmele ayrımı (`1:1` ve `27:30` korunur), QAC içerik-kökü / stop-root filtresi ve aynı sûre içi pasaj bağlam pencereleri.
- `channels.py`: 5 bağımsız kanal (`ar_char_tfidf`, `ar_morph_bm25`, `tr_bm25`, `dense_ar/tr`, `ontology_struct`), uzman kanal kotalı birleşim + RRF, çoklu sinyal mutabakat kapısı ve uyarlanabilir rerank kesmesi.
- `run.py`: `--profile colab-gpu` (`BAAI/bge-m3` + `BAAI/bge-reranker-v2-m3`) ve `--profile local-cpu` (ONNX `fastembed`) destekli, SQLite checkpoint’li sürdürülebilir CLI.
- `export_queue.py`: Her tamamlanan sûre için Antigravity (Bölüm B) tarafından doğrudan incelenecek `surah-NNN.queue.json` aday kuyruğunu üretir.
- `export_cross_surah.py`: Sûreler arası bağı olmayan ayetler için skorsuz aday kuyruğu üretir (`work/cross-surah/queues`). Embedding modeli gerektirmez.
- `lexical_numpy.py`: `rank_bm25` ve `scikit-learn` kurulu değilse aynı formülleri numpy ile hesaplar.
- `colab_part_a_discovery.ipynb`: Google Colab GPU (T4/L4/A100) üzerinde Google Drive checkpoint’li tek tıkla çalışan Bölüm A defteri.
- `tests/test_hybrid_v6.py`: Korpus bütünlüğü, besmele ayrımı, QAC içerik-kökü filtresi, tam 43.645 karşılaştırma, çoklu sinyal kapısı ve uyarlanabilir kesme birim testleri.

## Yerel Hızlı Doğrulama

```sh
.venv/bin/python -m unittest discover -s research/hybrid-v6/tests -v
.venv/bin/python research/hybrid-v6/run.py --profile local-cpu --surah-start 1 --surah-end 1 --no-rerank
```

## Google Colab GPU → Antigravity Akışı

1. `colab_part_a_discovery.ipynb` dosyasını Google Colab’da GPU runtime ile açın.
2. İlk test için `SURAH_START = 1`, `SURAH_END = 1` ile Fâtiha’yı doğrulayın; ardından `1..114` aralığını çalıştırın.
3. Drive’da oluşan `queues/surah-NNN.queue.json` dosyalarını Bölüm B incelemesi için Antigravity’ye verin.
