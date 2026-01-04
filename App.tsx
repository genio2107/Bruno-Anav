
import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  Upload, 
  Trash2, 
  ChevronRight, 
  ArrowLeft, 
  Loader2, 
  FileText, 
  Download, 
  Send,
  Plus,
  MessageSquare,
  Edit2,
  MapPin,
  Save,
  X,
  Image as ImageIcon
} from 'lucide-react';
import { ReportImage, ReportPrompt, TechnicalReport, AppStep, LocationData } from './types';
import { REPORT_PROMPTS as INITIAL_PROMPTS } from './constants';
import { generateReport, generateCustomPrompt } from './services/geminiService';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>('upload');
  const [images, setImages] = useState<ReportImage[]>([]);
  const [prompts, setPrompts] = useState<ReportPrompt[]>(INITIAL_PROMPTS);
  const [selectedPrompt, setSelectedPrompt] = useState<ReportPrompt | null>(null);
  const [report, setReport] = useState<TechnicalReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chatbot & Editing States
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<ReportPrompt | null>(null);

  const reportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Load custom prompts from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('techreport_custom_prompts');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setPrompts(prev => [...prev, ...parsed]);
      } catch (e) { console.error("Error loading saved prompts", e); }
    }
  }, []);

  const saveCustomPrompts = (newPrompts: ReportPrompt[]) => {
    const customOnly = newPrompts.filter(p => p.isCustom);
    localStorage.setItem('techreport_custom_prompts', JSON.stringify(customOnly));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    (Array.from(files) as File[]).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        
        let location: LocationData | undefined;
        try {
          const pos = await new Promise<GeolocationPosition | null>((resolve) => {
             navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), { timeout: 5000 });
          });
          if (pos) {
            location = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          }
        } catch (e) { console.warn("Geolocation failed", e); }

        setImages(prev => [
          ...prev, 
          { 
            id: Math.random().toString(36).substr(2, 9),
            url: URL.createObjectURL(file),
            base64,
            mimeType: file.type,
            location
          }
        ]);
      };
      reader.readAsDataURL(file);
    });
    // Reset inputs
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const startGeneration = async () => {
    if (!selectedPrompt || images.length === 0) return;
    setIsGenerating(true);
    setStep('generating');
    setError(null);

    try {
      const result = await generateReport(images, selectedPrompt.systemInstruction);
      setReport(result);
      setStep('review');
    } catch (err) {
      console.error(err);
      setError("Errore durante la generazione. Verifica la connessione e riprova.");
      setStep('prompt');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAiChat = async () => {
    if (!chatInput.trim()) return;
    setIsChatLoading(true);
    try {
      const result = await generateCustomPrompt(chatInput, editingPrompt || undefined);
      const newPrompt: ReportPrompt = {
        id: editingPrompt?.id || Math.random().toString(36).substr(2, 9),
        title: result.title || "Nuovo Modello",
        description: result.description || "Descrizione generata via AI",
        icon: editingPrompt?.icon || "✨",
        systemInstruction: result.systemInstruction || "",
        isCustom: true
      };

      if (editingPrompt) {
        const updated = prompts.map(p => p.id === editingPrompt.id ? newPrompt : p);
        setPrompts(updated);
        saveCustomPrompts(updated);
      } else {
        const updated = [...prompts, newPrompt];
        setPrompts(updated);
        saveCustomPrompts(updated);
      }
      
      setIsChatOpen(false);
      setChatInput("");
      setEditingPrompt(null);
    } catch (e) {
      console.error(e);
      alert("Errore nella generazione del prompt via AI.");
    } finally {
      setIsChatLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (!reportRef.current) return;
    const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Relazione_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const mainLocation = images.find(img => img.location)?.location;

  const renderStep = () => {
    switch (step) {
      case 'upload':
        return (
          <div className="max-w-4xl mx-auto p-4 animate-fadeIn flex flex-col min-h-[calc(100vh-140px)]">
            <header className="mb-6 text-center">
              <h1 className="text-3xl font-black text-slate-900 mb-2 uppercase tracking-tight">Acquisizione Foto</h1>
              <p className="text-slate-500 text-sm font-medium">Scatta foto in tempo reale o caricale dalla galleria</p>
            </header>

            {images.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white rounded-[40px] border-2 border-dashed border-slate-200 mb-20 shadow-inner">
                <div className="bg-slate-50 p-6 rounded-full mb-6">
                  <Camera size={48} className="text-slate-300" />
                </div>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs text-center">Nessuna foto acquisita.<br/>Inizia ora per creare il report.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-32">
                {images.map((img) => (
                  <div key={img.id} className="relative group aspect-square rounded-[24px] overflow-hidden border-2 border-slate-100 bg-white shadow-sm">
                    <img src={img.url} alt="Ispezione" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => removeImage(img.id)} 
                      className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-xl shadow-lg active:scale-90 transition-transform"
                    >
                      <Trash2 size={16} />
                    </button>
                    {img.location && (
                      <div className="absolute bottom-2 left-2 flex items-center gap-1 text-[9px] text-white font-black bg-blue-600/90 px-2 py-0.5 rounded-full backdrop-blur-sm">
                        <MapPin size={10} /> GPS OK
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Floating Mobile Action Bar */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-xl border-t border-slate-100 z-[60] flex flex-col gap-3 shadow-2xl safe-area-inset-bottom">
              <div className="flex gap-2">
                <button 
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-3 px-6 py-4 bg-blue-600 text-white rounded-[24px] font-black uppercase tracking-widest text-sm shadow-xl shadow-blue-500/20 active:scale-95 transition-all"
                >
                  <Camera size={20} /> Scatta
                </button>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-3 px-6 py-4 bg-slate-900 text-white rounded-[24px] font-black uppercase tracking-widest text-sm shadow-xl active:scale-95 transition-all"
                >
                  <ImageIcon size={20} /> Galleria
                </button>
              </div>
              
              <button
                disabled={images.length === 0}
                onClick={() => setStep('prompt')}
                className={`w-full flex items-center justify-center gap-3 px-6 py-5 rounded-[24px] font-black uppercase tracking-[0.2em] text-sm transition-all shadow-lg ${
                  images.length > 0 
                  ? 'bg-green-500 text-white hover:bg-green-600' 
                  : 'bg-slate-100 text-slate-300 cursor-not-allowed'
                }`}
              >
                Configura Report ({images.length}) <ChevronRight size={18} />
              </button>
            </div>

            {/* Hidden native inputs */}
            <input type="file" ref={cameraInputRef} accept="image/*" capture="environment" className="hidden" onChange={handleFileUpload} />
            <input type="file" ref={fileInputRef} multiple accept="image/*" className="hidden" onChange={handleFileUpload} />
          </div>
        );

      case 'prompt':
        return (
          <div className="max-w-4xl mx-auto p-4 animate-fadeIn">
             <header className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
              <div>
                <button onClick={() => setStep('upload')} className="flex items-center gap-2 text-slate-400 hover:text-slate-900 mb-4 transition-colors font-bold uppercase text-xs">
                  <ArrowLeft size={16} /> Torna alle foto
                </button>
                <h1 className="text-3xl font-black text-slate-900 uppercase">Modelli Report</h1>
                <p className="text-slate-500 font-medium">Seleziona il tipo di ispezione</p>
              </div>
              <button 
                onClick={() => { setEditingPrompt(null); setIsChatOpen(true); }}
                className="flex items-center justify-center gap-2 px-6 py-4 bg-white border-2 border-slate-200 text-slate-900 rounded-[24px] font-bold hover:border-blue-500 hover:text-blue-600 transition-all shadow-sm active:scale-95"
              >
                <MessageSquare size={18} /> Crea Nuovo con AI
              </button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-32">
              {prompts.map((p) => (
                <div 
                  key={p.id}
                  onClick={() => setSelectedPrompt(p)}
                  className={`relative p-6 rounded-[32px] transition-all border-2 cursor-pointer ${
                    selectedPrompt?.id === p.id 
                    ? 'border-blue-600 bg-blue-50 shadow-md ring-4 ring-blue-500/10' 
                    : 'border-slate-100 bg-white active:bg-slate-50 shadow-sm'
                  }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="text-4xl">{p.icon}</div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setEditingPrompt(p); setIsChatOpen(true); }}
                      className="p-3 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-colors"
                    >
                      <Edit2 size={20} />
                    </button>
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-900 mb-1">{p.title}</h3>
                    <p className="text-slate-500 text-sm leading-relaxed line-clamp-2">{p.description}</p>
                  </div>
                  {p.isCustom && (
                    <span className="absolute top-4 right-16 bg-amber-100 text-amber-700 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">Custom</span>
                  )}
                </div>
              ))}
            </div>

            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-xl border-t border-slate-100 z-[60] flex flex-col gap-3 shadow-2xl safe-area-inset-bottom">
              <button
                disabled={!selectedPrompt}
                onClick={startGeneration}
                className={`w-full flex items-center justify-center gap-3 px-6 py-5 rounded-[24px] font-black uppercase tracking-[0.3em] text-sm transition-all shadow-2xl ${
                  selectedPrompt 
                  ? 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 active:scale-95' 
                  : 'bg-slate-100 text-slate-300 cursor-not-allowed'
                }`}
              >
                Genera Relazione <FileText size={20} className="ml-2" />
              </button>
            </div>
          </div>
        );

      case 'generating':
        return (
          <div className="flex flex-col items-center justify-center min-h-[80vh] p-8 text-center animate-fadeIn">
            <div className="relative mb-12">
                <div className="absolute inset-0 bg-blue-500 rounded-full blur-[100px] opacity-20 animate-pulse"></div>
                <Loader2 size={100} className="text-blue-600 animate-spin relative" />
            </div>
            <h2 className="text-4xl font-black text-slate-900 mb-6 uppercase tracking-tight">IA al Lavoro...</h2>
            <div className="max-w-xs bg-white border border-slate-100 p-8 rounded-[40px] shadow-2xl">
               <p className="text-slate-500 leading-relaxed font-bold text-sm uppercase tracking-widest">
                Stiamo convertendo {images.length} foto in una relazione tecnica professionale.
              </p>
            </div>
          </div>
        );

      case 'review':
        if (!report) return null;
        return (
          <div className="max-w-5xl mx-auto p-4 animate-fadeIn">
            <header className="mb-6 flex flex-col gap-4 no-print">
              <div className="flex items-center gap-4">
                <button onClick={() => setStep('prompt')} className="p-4 bg-white hover:bg-slate-100 border border-slate-200 rounded-[20px] transition-all shadow-sm active:scale-90">
                  <ArrowLeft size={24} />
                </button>
                <div>
                  <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Relazione Pronta</h1>
                  <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em]">Anteprima Documento</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button 
                    onClick={downloadPDF}
                    className="flex items-center justify-center gap-3 px-6 py-4 bg-slate-900 text-white rounded-[24px] font-black uppercase tracking-widest text-xs shadow-xl"
                >
                  <Download size={18} /> Salva PDF
                </button>
                <button 
                    onClick={() => window.print()}
                    className="flex items-center justify-center gap-3 px-6 py-4 bg-white border-2 border-slate-200 text-slate-900 rounded-[24px] font-black uppercase tracking-widest text-xs shadow-sm"
                >
                  <FileText size={18} /> Stampa
                </button>
              </div>
            </header>

            <div className="pb-32">
              <div ref={reportRef} className="report-page shadow-none border border-slate-200 md:shadow-2xl md:border-0 rounded-none md:rounded-[40px] overflow-hidden">
                {/* Intestazione */}
                <div className="bg-slate-50 p-10 border-b-8 border-blue-600">
                  <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                    <div className="max-w-full">
                      <h2 className="text-4xl md:text-5xl font-black uppercase leading-none tracking-tighter text-slate-800 mb-4">{report.title}</h2>
                      <div className="flex items-center gap-3 text-blue-600 font-black uppercase text-[10px] tracking-[0.2em]">
                        <MapPin size={16} />
                        {report.locationInfo || "Ubicazione non specificata"}
                      </div>
                    </div>
                    <div className="bg-slate-900 text-white px-6 py-4 rounded-[20px] shadow-lg self-end md:self-start">
                       <p className="text-[9px] font-black uppercase opacity-40 tracking-[0.3em] mb-1">Data Relazione</p>
                       <p className="text-lg font-black">{report.date}</p>
                    </div>
                  </div>
                </div>

                <div className="p-10 space-y-10">
                  {/* Mappa Google se disponibile */}
                  {mainLocation && (
                    <div className="h-64 bg-slate-100 rounded-[32px] overflow-hidden border-2 border-slate-200 relative">
                      <img 
                        src={`https://maps.googleapis.com/maps/api/staticmap?center=${mainLocation.latitude},${mainLocation.longitude}&zoom=16&size=800x400&markers=color:blue%7C${mainLocation.latitude},${mainLocation.longitude}&key=YOUR_API_KEY`}
                        className="w-full h-full object-cover"
                        alt="Google Maps Location"
                        onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling?.classList.remove('hidden'); }}
                      />
                      <div className="hidden absolute inset-0 flex flex-col items-center justify-center bg-slate-50 text-slate-400">
                         <MapPin size={40} className="mb-2" />
                         <p className="text-xs font-black">GPS: {mainLocation.latitude.toFixed(5)}, {mainLocation.longitude.toFixed(5)}</p>
                      </div>
                    </div>
                  )}

                  <div className="bg-blue-50/50 p-8 rounded-[32px] border-2 border-blue-100">
                    <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.4em] mb-4">Sintesi Esecutiva</h3>
                    <p className="text-slate-800 text-xl leading-relaxed font-bold italic">"{report.summary}"</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {images.map((img, i) => (
                      <div key={img.id} className="relative rounded-[32px] overflow-hidden border-2 border-slate-100 aspect-video shadow-md">
                        <img src={img.url} className="w-full h-full object-cover" />
                        <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">
                          Dettaglio {i+1}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-10">
                    {report.sections.map((section, idx) => (
                      <div key={idx} className="relative pl-8">
                        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-blue-600 rounded-full opacity-10"></div>
                        <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-3 uppercase tracking-tighter">
                          <span className="text-blue-600 font-black text-xs bg-blue-50 w-8 h-8 rounded-full flex items-center justify-center">0{idx+1}</span>
                          {section.heading}
                        </h3>
                        <p className="text-slate-700 leading-relaxed text-lg">{section.content}</p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-slate-900 text-white p-10 rounded-[40px] shadow-2xl relative overflow-hidden">
                     <h3 className="text-2xl font-black mb-6 uppercase tracking-tight">Conclusioni Finali</h3>
                     <p className="text-slate-300 text-xl leading-relaxed italic border-l-4 border-blue-500 pl-6">{report.conclusions}</p>
                  </div>

                  <div>
                    <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.4em] mb-8 border-b-2 border-blue-50/50 pb-2 inline-block">Prossimi Passi</h3>
                    <div className="grid gap-3">
                      {report.recommendations.map((rec, idx) => (
                        <div key={idx} className="flex items-center gap-5 p-6 bg-slate-50 border border-slate-100 rounded-[24px]">
                          <span className="flex-shrink-0 w-10 h-10 rounded-[12px] bg-white border border-slate-200 text-slate-900 flex items-center justify-center font-black">
                            {idx + 1}
                          </span>
                          <p className="text-slate-700 font-black uppercase text-xs tracking-wide leading-tight">{rec}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-100 p-8 flex justify-between items-center text-[9px] font-black uppercase tracking-[0.3em] text-slate-400">
                  <p>Certificazione IA: #{Math.random().toString(36).substr(2, 8).toUpperCase()}</p>
                  <p>TechReport AI Professional</p>
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="bg-white border-b border-slate-100 px-6 py-4 sticky top-0 z-[70] no-print">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-500/30">
              <Camera className="text-white" size={20} />
            </div>
            <div className="flex flex-col">
               <span className="text-xl font-black text-slate-900 leading-none tracking-tighter">TechReport<span className="text-blue-600">AI</span></span>
               <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest mt-0.5">Mobile Pro Edition</span>
            </div>
          </div>
          {step !== 'upload' && step !== 'generating' && (
            <button 
              onClick={() => { if(confirm("Annullare tutto?")) window.location.reload(); }}
              className="p-2 text-red-500 bg-red-50 rounded-lg active:scale-90 transition-all"
            >
              <Trash2 size={20} />
            </button>
          )}
        </div>
      </nav>

      <main className="flex-1 overflow-x-hidden">
        {error && (
            <div className="mx-4 my-6 bg-red-50 border-2 border-red-100 text-red-600 p-5 rounded-[24px] flex items-center gap-4 animate-shake">
                <Trash2 size={20} />
                <p className="font-bold text-sm uppercase tracking-tight">{error}</p>
            </div>
        )}
        {renderStep()}
      </main>

      {/* MODAL AI CHATBOT / EDITOR */}
      {isChatOpen && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-4 bg-slate-900/40 backdrop-blur-md animate-fadeIn">
          <div className="bg-white w-full max-w-2xl rounded-t-[40px] md:rounded-[40px] shadow-2xl overflow-hidden border-t-2 md:border-2 border-slate-200 flex flex-col max-h-[90vh]">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
               <div>
                  <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">{editingPrompt ? "Edit Modello" : "Crea con AI"}</h3>
                  <p className="text-slate-400 text-xs font-black uppercase tracking-widest mt-1">Configurazione Modello</p>
               </div>
               <button onClick={() => { setIsChatOpen(false); setEditingPrompt(null); }} className="p-4 bg-slate-50 hover:bg-slate-100 rounded-[20px] transition-colors">
                 <X size={24} />
               </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8">
               {editingPrompt && (
                 <div className="mb-8 p-6 bg-blue-50 border-2 border-blue-100 rounded-[24px]">
                    <div className="text-[10px] font-black uppercase text-blue-600 mb-2 tracking-[0.2em]">Modello Origine</div>
                    <div className="text-lg font-black text-slate-800 mb-1">{editingPrompt.title}</div>
                    <div className="text-sm text-slate-600 italic">"{editingPrompt.description}"</div>
                 </div>
               )}

               <div className="relative">
                  <textarea
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={editingPrompt ? "Cosa vuoi cambiare?" : "Descrivi la tua necessità (es: Relazione per perdite acqua in condomini...)"}
                    className="w-full h-48 p-8 bg-slate-50 border-2 border-slate-100 rounded-[32px] focus:border-blue-600 focus:bg-white transition-all outline-none text-lg font-bold resize-none"
                  />
               </div>
            </div>

            <div className="p-8 bg-white border-t border-slate-100 flex flex-col gap-3">
               <button 
                 onClick={handleAiChat}
                 disabled={isChatLoading || !chatInput.trim()}
                 className={`flex items-center justify-center gap-3 px-10 py-5 rounded-[24px] font-black uppercase tracking-[0.3em] text-sm transition-all shadow-xl ${
                    isChatLoading || !chatInput.trim()
                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                 }`}
               >
                 {isChatLoading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                 {editingPrompt ? "Aggiorna" : "Genera Modello"}
               </button>
               <button 
                 onClick={() => { setIsChatOpen(false); setEditingPrompt(null); }}
                 className="py-4 text-xs font-black uppercase tracking-widest text-slate-400"
               >
                 Chiudi senza salvare
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
