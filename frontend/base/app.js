
BaseApp = class {
    static Detection       = BaseDetection;
    static Download        = BaseDownload;
    static ViewControls    = ViewControls;
    static Settings        = BaseSettings;
    static FileInput       = BaseFileInput;
    static Training        = BaseTraining;
    static Boxes           = BaseBoxes;
    static Sorting         = BaseSorting;
    static ImageLoading    = BaseImageLoading;


    static NEGATIVE_CLASS  = 'N/A'

    static init(){
        if(!window.location.href.startsWith('file://')){
            this.Settings.load_settings();
            setup_sse()
        }

        $('#filetable.accordion').accordion({
            duration:  0, 
            onOpening: function() { GLOBAL.App.ImageLoading.on_accordion_open(this) },
        })
        $(document).on('keydown', event => this.on_filetable_keydown(event))

        $('.tabs.menu .item').tab({onLoad: path => {
            if(path=='training')
                this.Training.refresh_tab()
        } });
        this.FileInput.setup_drag_and_drop()
    }

    static on_filetable_keydown(event){
        if(event.key != 'ArrowUp' && event.key != 'ArrowDown')
            return;
        if(!$('#filetable').is(':visible'))
            return;
        if($(event.target).is('input, textarea, select') || $('.ui.modal.active, .ui.dropdown.visible').length)
            return;

        const $rows = $('#filetable tbody tr.title.table-row')
        if($rows.length == 0)
            return;

        const $active    = $rows.filter('.active')
        const active_idx = $rows.index($active)
        const delta      = (event.key == 'ArrowDown') ? 1 : -1
        const next_idx   = ($active.length == 0)
            ? ((delta > 0) ? 0 : $rows.length - 1)
            : active_idx + delta
        if(next_idx < 0 || next_idx >= $rows.length)
            return;

        event.preventDefault()
        $('#filetable.accordion').accordion('open', next_idx)
    }
}



GLOBAL = {
    //overwritten downstream
    App: BaseApp,

    settings: {
        active_models: {
            detection : undefined,               //modelname
            //other types downstream
        }
    },
    available_models: [
        /* { name:"Modelname", properties:{} } */
    ],

    files:            [],                        //Array of FILE objects
    event_source:     undefined,                 //EventSource object
    cancel_requested: false,
}



InputFile = class extends File {
    results = undefined;

    constructor(file){
        super([file], file.name, {type: file.type, lastModified:file.lastModified})
    }

    set_results(raw_results) {
        this.results = raw_results
        
        if(raw_results?.labels){
            this.results.predictions = raw_results.labels?.map(sort_object_by_value) ?? [];
            this.results.labels      = this.results.predictions.map(p => Object.keys(p)[0])
        }
    }
}



//set up server-side events
function setup_sse(){
    GLOBAL.event_source = new EventSource('/stream');
    //GLOBAL.event_source.onerror   = (x) => console.error('SSE Error', x);
}


