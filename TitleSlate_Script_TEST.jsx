/******************  Variable Definitions and Calculations ******************/
var mainWindow, dataFile, dataItem, exportFolder, initialTemplateCompArray = [], dataObjArray = [], compsToRenderArray = [], usedPlaceholderArray = [];

var numDataObjs, numReadyToRender, numPlayers, numCoaches;

var alertString = "", sendAlert = false;

// Default file paths
var defaultFile = new File("/Volumes/LAC_Video/WORKING/PROJECTS/2026/_TTG_HIGHLIGHTS/2026_TTG_HIGHLIGHTS/GRAPHICS/TITLE_SLATE/Data/Default_SmallSample.tsv");
var defaultExportFolder = Folder("/Volumes/LAC_Video/WORKING/PROJECTS/2026/_TTG_HIGHLIGHTS/2026_TTG_HIGHLIGHTS/GRAPHICS/TITLE_SLATE/_Exports/");
var pngFolderPath = "/Volumes/LAC_Video/WORKING/PROJECTS/2026/_TTG_HIGHLIGHTS/2026_TTG_HIGHLIGHTS/GRAPHICS/TITLE_SLATE/Headshot_PNGs/";

// Populate initialTemplateCompArray with the names of all TEMPLATE compositions in the project
for (var i = 1; i <= app.project.numItems; i++) {
    if (app.project.item(i) instanceof CompItem && (app.project.item(i).name.indexOf("TEMPLATE") !== -1)) {
            initialTemplateCompArray.push(app.project.item(i).name);
    }
}

// Define my comp objects and folders
var renderCompFolder = addNewFolder("01_PlayerCoach RENDER Comps");
var preCompsFolder = addNewFolder("02_PlayerCoach PreComps");
var headshotsFolder = addNewFolder("03_Headshots");

var mainTemplateComp = checkCompExistsInProject("000_TitleSlate_TEMPLATE");
var testingTemplateComp = checkCompExistsInProject("zz_TEMPLATE Testing Comp");

var headshotPreCompTemplate = checkCompExistsInProject("Headshot_PreComp_Template");
var slideInfoPreCompTemplate = checkCompExistsInProject("SlideInfo_PreComp_Template");
var transitionPreCompTemplate = checkCompExistsInProject("Transition_PreComp_Template");


/****************** UI Setup ******************/
// Window
//  -  Tabbed Panels
//      - File Input Panel
//          - File Input & Default File Buttons
//      - Render Options Panel
//          - Export Folder Location
//          - Output modules
//          - Checkbox to render generated comps after creation
//  -  Generate Comps Panel
//      -  Select TEMPLATE comp dropdown
//      -  Generate 1 Comp Button and dropdown
//      -  Generate "Ready" Comps
//      -  Generate ALL (#) Comps
//  -  Render Warning Text (enabled if checkbox is selected in Render Options Panel)

// Set up Main Window object
mainWindow = new Window("palette", "Title Slate Generator Script!", undefined);
mainWindow.orientation = "column";

var mainWindowHeadingGroup = mainWindow.add("group", undefined, "Main Window Heading Group");
mainWindowHeadingGroup.orientation = "column";
var mainWindowIcon = mainWindowHeadingGroup.add("image", undefined, File("/Volumes/LAC_Video/WORKING/PROJECTS/2026/_TTG_HIGHLIGHTS/2026_TTG_HIGHLIGHTS/GRAPHICS/TITLE_SLATE/Script/bolt.png"));
mainWindowIcon.preferredSize = [90,40];
var mainWindowHeading = mainWindowHeadingGroup.add("statictext", undefined, "TTG Title Slate Generator");
// mainWindowHeading.graphics.font = "Arial-Bold:24"; // this doesn't work :(


// Set up Tabbed Panels
var tabbedPanel = mainWindow.add("tabbedpanel", undefined);
tabbedPanel.alignChildren = ["fill", "fill"];
var tabFileInput = tabbedPanel.add("tab", undefined, "File Input");
var tabRenderOptions = tabbedPanel.add("tab", undefined, "Render Options");
// tabRenderOptions.enabled = false; // Disable Render Options tab for now
var tabMiscOptions = tabbedPanel.add("tab", undefined, "Misc Options");
tabMiscOptions.enabled = false; // Disable Misc Options tab for now

// TABBED PANEL 1: File Input
var tabFileInputHeadingText = tabFileInput.add("statictext", undefined, "Select .tsv file:");

// Create a group for the file input button and the file path display
var tabFileInputGroup1 = tabFileInput.add("group", undefined, "File Input Group");
tabFileInputGroup1.alignChildren = "center";
var tabFileInputBtn = tabFileInputGroup1.add("button", undefined, "File Input");
var tabFileInputFilePath = tabFileInputGroup1.add("statictext", undefined, "No file selected", {
    truncate: "middle"
});
tabFileInputFilePath.preferredSize.width = 250;
// Open file dialog when the button is clicked and display the selected file path in the static text field
tabFileInputBtn.onClick = function() {
    dataFile = File.openDialog("Select a TSV file", "*.tsv");
    if (dataFile) {
        tabFileInputFilePath.text = dataFile.fsName;
        createDataObjectsFromTSV(dataFile);
        enableCompPanelButtons();
    } else {
        alert("No file selected.");
    }
    // alert("Selected file: " + dataFile.fsName);
};
// Selects a defined default file
var tabFileInputBtnDefaultFile = tabFileInput.add("button", undefined, "Use Default File");
tabFileInputBtnDefaultFile.onClick = function() {
    dataFile = defaultFile;
    if (dataFile.exists) {
        tabFileInputFilePath.text = dataFile.fsName;
        createDataObjectsFromTSV(dataFile);
        enableCompPanelButtons();
    } else {
        alert("Default file not found at: " + defaultFilePath);
    }
};

var tabFileInputStats = tabFileInput.add("statictext", undefined, "No data loaded", {
    multiline: true
});
tabFileInputStats.preferredSize = [300, 60];
tabFileInputStats.enabled = false; // Set to disabled to give it a "grayed out" appearance

// TABBED PANEL 2: Render Options
var tabRenderOptionsExportText = tabRenderOptions.add("statictext", undefined, "Set export folder:");
var tabRenderOptionsExportGroup = tabRenderOptions.add("group", undefined, "Export Folder Group");
tabRenderOptionsExportGroup.alignChildren = "center";
var tabRenderOptionsExportBtn = tabRenderOptionsExportGroup.add("button", undefined, "Select Export Folder");
var tabRenderOptionsExportPath = tabRenderOptionsExportGroup.add("statictext", undefined, "No folder selected", {
    truncate: "middle"
});
tabRenderOptionsExportPath.preferredSize.width = 250;
// Open folder dialog when the button is clicked and display the selected folder path in the static text field
tabRenderOptionsExportBtn.onClick = function() {
    exportFolder = Folder.selectDialog("Select an export folder");
    if (exportFolder) {
        tabRenderOptionsExportPath.text = exportFolder.fsName;
    } else {
        alert("No folder selected.");
    }
};
// Selects a defined default export folder
var tabRenderOptionsBtnExportDefault = tabRenderOptions.add("button", undefined, "Use Default Export Folder");
tabRenderOptionsBtnExportDefault.onClick = function() {
    exportFolder = defaultExportFolder;
    if (exportFolder.exists) {
        tabRenderOptionsExportPath.text = exportFolder.fsName;
    } else {
        alert("Default export folder not found at: " + defaultExportFolder.fsName);
    }
};
// Divider
var tabRenderOptionsDivider = tabRenderOptions.add("panel", undefined, undefined, {borderStyle: "sunken"});
tabRenderOptionsDivider.preferredSize.height = 2;
tabRenderOptionsDivider.alignment = "fill";
// Group - Output Module
var tabRenderOptionsOutputModuleGroup = tabRenderOptions.add("group", undefined, "Output Module Group");
tabRenderOptionsOutputModuleGroup.orientation = "row";
var tabRenderOptionsOutputModuleLabel = tabRenderOptionsOutputModuleGroup.add("statictext", undefined, "Output Module:");
var tabRenderOptionsOutputModuleDropdown = tabRenderOptionsOutputModuleGroup.add("dropdownlist", undefined, ["High Quality with Alpha"]);
tabRenderOptionsOutputModuleDropdown.selection = 0; // Set default selection
// Checkbox to render comps after generation
var tabRenderOptionsCheckbox = tabRenderOptions.add("checkbox", undefined, "Add comps to render queue after generation");
tabRenderOptionsCheckbox.value = false; // Set default value to unchecked
tabRenderOptionsCheckbox.onClick = function() {
    if (tabRenderOptionsCheckbox.value) {
        renderWarningText.visible = true;
        alert("WARNING: All generated comps will be added to the render queue and rendered immediately after generation.");
    } else {
        renderWarningText.visible = false;
    }
};
var tabRenderOptionsQueueGroup = tabRenderOptions.add("group", undefined, "Render Queue Group");
tabRenderOptionsQueueGroup.orientation = "row";
var tabRenderOptionsClearQueueBtn = tabRenderOptionsQueueGroup.add("button", undefined, "Clear Queue");
tabRenderOptionsClearQueueBtn.onClick = function() {

    if (app.project.renderQueue.numItems > 0) {
        app.beginUndoGroup("Clear Render Queue");
        for (var i = app.project.renderQueue.numItems; i >= 1; i--) {
            app.project.renderQueue.item(i).remove();
        }
        alert("Render queue cleared. All items removed.");
        app.endUndoGroup();
    } else {
        alert("Render queue is already empty.");
    }
};
var tabRenderOptionsAddToQueueBtn = tabRenderOptionsQueueGroup.add("button", undefined, "Add Comps to Queue");
tabRenderOptionsAddToQueueBtn.onClick = function() {
    compsToRenderArray = []; 
    for (var i = 1; i <= renderCompFolder.numItems; i++) {
        compsToRenderArray.push(renderCompFolder.item(i));
    }
    renderComps();
}
var tabRenderOptionsRenderBtn = tabRenderOptionsQueueGroup.add("button", undefined, "Start Render");
tabRenderOptionsRenderBtn.onClick = function() {
    if (app.project.renderQueue.numItems > 0) {
        app.project.renderQueue.render();
    } else {
        alert("Render queue is empty. Please add comps to the queue before starting the render.");
    }
};
            


// PANEL: Generate Comps
var compPanel = mainWindow.add("panel", undefined, "Generate Comps");
compPanel.orientation = "column";
compPanel.enabled = false; // Disable panel until a file is selected in the File Input tab

function enableCompPanelButtons() {
    compPanel.enabled = true;
}

// Create a dropdown menu to select a template composition for duplication
var compPanelDropdownGroup = compPanel.add("group", undefined, "Dropdown Group");
compPanelDropdownGroup.orientation = "row";
var compPanelDropdownLabel = compPanelDropdownGroup.add("statictext", undefined, "Select Template Comp:");
var compPanelDropdown = compPanelDropdownGroup.add("dropdownlist", undefined, initialTemplateCompArray);
compPanelDropdown.selection = 0; // Set default selection

// Create buttons and dropdown for generating comps based on selected template and data objects
var compPanelGenerateOneCompGroup = compPanel.add("group", undefined, "Generate One Comp Group");
compPanelGenerateOneCompGroup.orientation = "row";
var compPanelBtnGenerateOneComp = compPanelGenerateOneCompGroup.add("button", undefined, "Generate One Comp ->");
var compPanelPickOne = compPanelGenerateOneCompGroup.add("dropdownlist", undefined, ["Justin Herbert", "Jim Harbaugh", "Derwin James, Jr.", "Ben Herbert", "-", "Random"]);
compPanelPickOne.selection = 5; // Set default selection to "Random"

compPanelBtnGenerateOneComp.onClick = function() {
    app.beginUndoGroup("Generate One Comp");
    if (dataObjArray.length === 0) {
        alert("Please select a TSV file and create data objects before generating compositions.");
        return;
    }

    var dataObjToMakeCompFor;
    var filterName, formattedCompName;

    switch (compPanelPickOne.selection.index) {
        case 0:
            filterName = "Justin Herbert";
            formattedCompName = "10_JustinHerbert";
            break;
        case 1:
            filterName = "Jim Harbaugh";
            formattedCompName = "Coach_JimHarbaugh";
            break;
        case 2:
            filterName = "Derwin James, Jr.";
            formattedCompName = "03_DerwinJamesJr";
            break;
        case 3:
            filterName = "Ben Herbert";
            formattedCompName = "Coach_BenHerbert";
            break;
        case 5:
            var findRandomComp = true;
                
            if (renderCompFolder.numItems == dataObjArray.length) {
                alert("Comps for all players/coaches in the data file already exist in the project. No more comps can be generated.");
                return;
            }

            do {
                // Random selection
                var randomIndex = Math.floor(Math.random() * dataObjArray.length);
                dataObjToMakeCompFor = dataObjArray[randomIndex];

                // Use the selected data object to create the comp name to check
                var name = dataObjToMakeCompFor.name;
                var nameTrimmed = name.replace(/[\s,.'’]/g, '');
                var isPlayer = dataObjToMakeCompFor.playerOrCoach === "Player" ? true : false;

                // Player or Coach conditional
                if (isPlayer) {
                    formattedCompName = dataObjToMakeCompFor.number + "_" + nameTrimmed;
                } else {
                    formattedCompName = "Coach_" + nameTrimmed;
                }
                if (!checkCompExistsInProject(formattedCompName)) {
                    findRandomComp = false; // Exit loop if comp doesn't already exist
                }
            } while (findRandomComp);
            break;
    }

    if (compPanelPickOne.selection.index !== 5) {
        for (var i = 0; i < dataObjArray.length; i++) {
            if (dataObjArray[i].name === filterName) {
                dataObjToMakeCompFor = dataObjArray[i];
                break;
            }
        }
    }

    compsToRenderArray = [], usedPlaceholderArray = [];
    var newComp = generateCompFromTemplate(compPanelDropdown.selection.text, dataObjToMakeCompFor);
    compsToRenderArray.push(newComp);
    if (usedPlaceholderArray.length > 0) {
        alert("This comp used a placeholder image: \n" + usedPlaceholderArray.join("\n"));
    }

    if(sendAlert) {
        alertString = "The comp for " + dataObjToMakeCompFor.name + " already exists in the project";
        alert(alertString);
        sendAlert = false;
    }

    //alert("Single comp generated");
    generatedCompText.text = "Generated comp for: " + dataObjToMakeCompFor.name;
    generatedCompText.enabled = true; // Enable the text after setting the comp name

    app.endUndoGroup();

    if (tabRenderOptionsCheckbox.value && compsToRenderArray.length > 0) {
        renderComps();
    }
    
};


var compPanelGenerateCompsBtnsGroup = compPanel.add("group", undefined, "Generate Ready Comps Group");
compPanelGenerateCompsBtnsGroup.orientation = "row";
// Generate "Ready" comps based on selected template and data objects with "Ready" status
var compPanelBtnGenerateReadyComps = compPanelGenerateCompsBtnsGroup.add("button", undefined, "Generate 'Ready' Comps");
compPanelBtnGenerateReadyComps.preferredSize.width = 150;

compPanelBtnGenerateReadyComps.onClick = function() {
    app.beginUndoGroup("Generate 'Ready' Comps");
    if (dataObjArray.length === 0) {
        alert("Please select a TSV file and create data objects before generating compositions.");
        return;
    }
    if (renderCompFolder.numItems == dataObjArray.length) {
        alert("Comps for all players/coaches in the data file already exist in the project. No more comps can be generated.");
        return;
    }

    compsToRenderArray = [], usedPlaceholderArray = [];

    alertString = "The comps for these players already existed in the project:\r";
    for (var i = 0; i < dataObjArray.length; i++) {
        if (dataObjArray[i].status == "Ready") {
            var newComp = generateCompFromTemplate(compPanelDropdown.selection.text, dataObjArray[i]);
            compsToRenderArray.push(newComp);
        }
    }
    if (usedPlaceholderArray.length > 0) {
        alert("These comps used a placeholder image: \n" + usedPlaceholderArray.join("\n"));
    }

    if(sendAlert) {
        alert(alertString);
        alertString = "";
        sendAlert = false;
    }

    //alert("All 'Ready' comps generated");
    generatedCompText.text = "Generated 'Ready' comps";
    generatedCompText.enabled = true; // Enable the text after setting the comp name
    app.endUndoGroup();

    if (tabRenderOptionsCheckbox.value && compsToRenderArray.length > 0) {
        renderComps();
    }
};

// Generate ALL comps in dataObjArray based on selected template
var compPanelBtnGenerateAllComps = compPanelGenerateCompsBtnsGroup.add("button", undefined, "Generate All Comps");
compPanelBtnGenerateAllComps.preferredSize.width = 150;

compPanelBtnGenerateAllComps.onClick = function() {
    app.beginUndoGroup("Generate All Comps");
    if (dataObjArray.length === 0) {
        alert("Please select a TSV file and create data objects before generating compositions.");
        return;
    }
    if (renderCompFolder.numItems == dataObjArray.length) {
        alert("Comps for all players/coaches in the data file already exist in the project. No more comps can be generated.");
        return;
    }

    compsToRenderArray = [], usedPlaceholderArray = [];

    alertString = "The comps for these players already existed in the project:\r";
    for (var i = 0; i < dataObjArray.length; i++) {
        var newComp = generateCompFromTemplate(compPanelDropdown.selection.text, dataObjArray[i]);
        compsToRenderArray.push(newComp);
        // var newComp = duplicateComp(compPanelDropdown.selection.text);
        // insertDataIntoComp(newComp, dataObjArray[i]);
    }
    if (usedPlaceholderArray.length > 0) {
        alert("These comps used a placeholder image: \n" + usedPlaceholderArray.join("\n"));
    }

    if(sendAlert) {
        alert(alertString);
        alertString = "";
        sendAlert = false;
    }

    //alert("All comps generated");
    generatedCompText.text = "All comps generated";
    generatedCompText.enabled = true; // Enable the text after setting the comp name
    app.endUndoGroup();

    if (tabRenderOptionsCheckbox.value && compsToRenderArray.length > 0) {
        renderComps();
    }
};

// Divider
var compPanelDivider = compPanel.add("panel", undefined, undefined, {borderStyle: "sunken"});
compPanelDivider.preferredSize.height = 2;
compPanelDivider.alignment = "fill";

// Make new Player/Coach comp
var compPanelMakeNewCompGroup = compPanel.add("group", undefined, "Make New Comp Group");
compPanelMakeNewCompGroup.orientation = "row";
var compPanelBtnMakeNewComp = compPanelMakeNewCompGroup.add("button", undefined, "Make New Player/Coach Comp");
compPanelBtnMakeNewComp.enabled = false; // Disable button for now since it requires user input for the data object


// Text info
// var renderWarningText = mainWindow.add("statictext", undefined, "!!! COMPS WILL RENDER AFTER GENERATION !!!");
// renderWarningText.visible = false; // Hide warning text by default
var generatedCompText = mainWindow.add("statictext", undefined, "");
generatedCompText.preferredSize.width = 300;
generatedCompText.enabled = false; // Set to disabled to give it a "grayed out" appearance

var windowBtnGroup = mainWindow.add("group", undefined, "Window Button Group");
windowBtnGroup.alignment = "center";
var windowBtnClose = windowBtnGroup.add("button", undefined, "Close");
windowBtnClose.onClick = function() {
    mainWindow.close();
};
var windowBtnRefreshScript = windowBtnGroup.add("button", undefined, "Refresh Script");
windowBtnRefreshScript.onClick = function() {
    mainWindow.close();
    $.evalFile(File("/Volumes/LAC_Video/WORKING/PROJECTS/2026/_TTG_HIGHLIGHTS/2026_TTG_HIGHLIGHTS/GRAPHICS/TITLE_SLATE/Script/TitleSlate_Script_TEST.jsx"));
}
/****************** End of UI Setup ******************/









/****************** Functions Definitions ******************/

// Function to add a new folder to the project if it doesn't already exist, returns a folder object
function addNewFolder(folderName) {
    // Checks if folderName exists in project, if not creates it
    var folder = checkFolderExistsInProject(folderName);
    // if folder var is still null, create the folder
    if (!folder) {
        folder = app.project.items.addFolder(folderName);
        // alert("Folder '" + folderName + "' created.");
    }

    return folder;
};

// Function to add a data file to the project if it doesn't already exist, returns the imported file object
function addDataFileToProject(file, folder) {
    var decodedFileName = File.decode(file.name);
    
    // alert("File to add: " + decodedFileName);

    for (var i = 1; i <= app.project.numItems; i++) {
        // alert("Checking project item: " + app.project.item(i).name);
        if (app.project.item(i).name === decodedFileName) {
            alert("File '" + decodedFileName + "' already exists in the project.");
            return app.project.item(i);
        }
    }
    var importedFile = app.project.importFile(new ImportOptions(file));
    
    if (folder) {
        importedFile.parentFolder = folder;
    }
    
    return importedFile;
};

function generateCompFromTemplate(templateCompName, dataObj) {
    // Variable Definitions
    var name = dataObj.name;
    var nameTrimmed = name.replace(/[\s,.'’]/g, '');
    var isPlayer = dataObj.playerOrCoach === "Player" ? true : false;
    var formattedCompName = null;

    // Player or Coach conditional
    if (isPlayer) {
        formattedCompName = dataObj.number + "_" + nameTrimmed;
    } else {
        formattedCompName = "Coach_" + nameTrimmed;
    }
    // Check if a comp of the Player/Coach already exists, 
    // if so, stop the function and alert the user to prevent duplicate comps from being generated
    if (checkCompExistsInProject(formattedCompName)) {
        alertString +=  name + "\r";
        sendAlert = true;
        return;
    }
    // comp.name = formattedCompName;
    var newComp = duplicateComp(templateCompName);
    // alert(formattedCompName);
    insertDataIntoComp(newComp, dataObj);

    //newComp.openInViewer();
    
    return newComp;
};
// Function to duplicate a composition by name, returns the duplicated composition object
function duplicateComp(compName, newCompName) {
    var originalComp = null;
    var duplicatedComp = null;
    for (var i = 1; i <= app.project.numItems; i++) {
        if (app.project.item(i).name === compName && app.project.item(i) instanceof CompItem) {
            originalComp = app.project.item(i);
            break;
        }
    }
    
    if (originalComp) {
        duplicatedComp = originalComp.duplicate();
        duplicatedComp.name = compName + " Copy";
        // alert("Composition '" + compName + "' duplicated as '" + duplicatedComp.name + "'.");
    } else {
        alert("Composition '" + compName + "' not found.");
    }

    if (newCompName) {
        duplicatedComp.name = newCompName;
    }

    return duplicatedComp;
};

// Function to read a TSV file and create an array of data objects based on the file contents
function createDataObjectsFromTSV(file) {
    dataObjArray = []; // Clear the array before populating it

    dataFile.open("r");
    var tsvData = dataFile.read().toString();
    dataFile.close();

    
    var headers = ["rowIndex", "status", "playerOrCoach", "name", "positionOrTitle", "college", "number", "season", "hometown", "headshotFileName", "headshotMade", "exportPath", "errorNote"];
    var rows = tsvData.split("\n");

    // alert("Headers: " + headers.join(", "));
    // Pushes all rows of data (except header) into dataObjArray as objects with key:value pairs based on headers array
    for (var i = 1; i < rows.length; i++) { // Start from 1 to skip header row
        var columns = rows[i].split("\t");
        var dataObj = {};
        for (var j = 0; j < headers.length; j++) {
            dataObj[headers[j]] = columns[j-1] 
        }
        dataObjArray.push(dataObj);
    }
    
    updateDataStats(dataObjArray);
    // Filters out "Ready" comps to a readyCompsArray
    var readyObjArray = [];
    for (var i = 0; i < dataObjArray.length; i++) {
        if (dataObjArray[i].status == "Ready") {
            readyObjArray.push(dataObjArray[i]);
        }
    }

    // Updates button text with number of comps that will be generated based on the data file
    compPanelBtnGenerateReadyComps.text = "Generate 'Ready' (" + readyObjArray.length + ") Comps";
    compPanelBtnGenerateAllComps.text = "Generate All (" + dataObjArray.length +") Comps";
    // alert(dataObjArray[1].name);
};

// Function to insert data from a data object into the corresponding text layers of a composition
function insertDataIntoComp(comp, dataObj) {
    // Variable Definitions
    var name = dataObj.name;
    var nameTrimmed = name.replace(/[\s,.'’]/g, '');
    var sznTitle, college, posHome;
    var isPlayer = dataObj.playerOrCoach === "Player" ? true : false;
    var tempCompName = null;

    

    // Player or Coach conditional
    if (isPlayer) {
        if(dataObj.season == "R") {
            sznTitle = "Rookie";
        } else {
            sznTitle = getOrdinalSuffix(parseInt(dataObj.season));
        }
        college = dataObj.college;
        posHome = dataObj.positionOrTitle;

        tempCompName = dataObj.number + "_" + nameTrimmed;
    } else {
        sznTitle = dataObj.positionOrTitle;
        college = dataObj.college;
        posHome = dataObj.hometown;

        tempCompName = "Coach_" + nameTrimmed;
    }
    comp.name = tempCompName;

    var newPreCompFolder = addNewFolder(tempCompName + "_PreComps");
    newPreCompFolder.parentFolder = preCompsFolder;

    // var mogrtTextInfoProperties = comp.layers.byName("MOGRT_TextInfo").property("ADBE Layer Overrides");
    // mogrtTextInfoProperties.property("Player/Coach Select").setValue(isPlayer ? 1 : 2);
    // mogrtTextInfoProperties.property("Name Displayed").setValue(name);
    // mogrtTextInfoProperties.property("Season Year or Coaching Title").setValue(sznTitle);
    // mogrtTextInfoProperties.property("College Name").setValue(college);
    // mogrtTextInfoProperties.property("Player Position or Hometown").setValue(posHome);

    
    
    // Handle heashotprecomp updating
    var newHeadshotPreComp = duplicateComp(headshotPreCompTemplate.name, comp.name + "_Headshot_PreComp");

    // alert("Looking for headshot file at: " + pngFolderPath + dataObj.headshotFileName);
    var headshot = importPlaceholderImage(); // Import placeholder image by default

    // If png file exists AND is in project, set headshot to the existing FootageItem.
    // If png file exists AND is NOT in project, import the png and use the new FootageItem.
    if (dataObj.headshotMade === "TRUE" && checkFileExistsInProject(dataObj.headshotFileName)) {
        headshot = checkFileExistsInProject(dataObj.headshotFileName);
    } else if (dataObj.headshotMade === "TRUE" && !(checkFileExistsInProject(dataObj.headshotFileName))){
        var imageFile = File(pngFolderPath + dataObj.headshotFileName);
        headshot = app.project.importFile(new ImportOptions(imageFile));
    } else {
    }


    headshot.parentFolder = headshotsFolder;
    newHeadshotPreComp.layer(1).remove(); // Remove the existing placeholder image layer in the headshot precomp
    newHeadshotPreComp.layers.add(headshot);
    if (headshot.name == "_Placeholder.png") {
        usedPlaceholderArray.push(comp.name);
    }
    newHeadshotPreComp.parentFolder = newPreCompFolder;
    
    // alert("Headshot '" + dataObj.headshotFileName + "' imported and added to the composition.");
    //comp.layers.byName("Headshot_PreComp_Template").replaceSource(newHeadshotPreComp, false);
    
    // Handle SlideInfoPreComp updating
    var newSlideInfoPreComp = duplicateComp(slideInfoPreCompTemplate.name, comp.name + "_SlideInfo_PreComp");
    newSlideInfoPreComp.parentFolder = newPreCompFolder;

    var mogrtTextInfoProperties = newSlideInfoPreComp.layers.byName("MOGRT_TextInfo").property("ADBE Layer Overrides");
    mogrtTextInfoProperties.property("Player/Coach Select").setValue(isPlayer ? 1 : 2);
    mogrtTextInfoProperties.property("Name Displayed").setValue(name);
    mogrtTextInfoProperties.property("Season Year or Coaching Title").setValue(sznTitle);
    mogrtTextInfoProperties.property("College Name").setValue(college);
    mogrtTextInfoProperties.property("Player Position or Hometown").setValue(posHome);

    newSlideInfoPreComp.layers.byName("Headshot_PreComp_Template").replaceSource(newHeadshotPreComp, false);

    comp.layers.byName("SlideInfo_PreComp_Template").replaceSource(newSlideInfoPreComp, false);

    // Handle TransitionPreComp updating
    var newTransitionPreComp = duplicateComp(transitionPreCompTemplate.name, comp.name + "_Transition_PreComp");
    newTransitionPreComp.parentFolder = newPreCompFolder;

    newTransitionPreComp.layers.byName("Headshot_PreComp_Template").replaceSource(newHeadshotPreComp, false);

    comp.layers.byName("Transition_PreComp_Template").replaceSource(newTransitionPreComp, false);

    
    
    
    comp.parentFolder = renderCompFolder;
};

// Function to import a placeholder image, checks if the image already exists, 
// returns the imported footage item
function importPlaceholderImage() {
    var placeholderFile = File(pngFolderPath + "_Placeholder.png");
    if (!placeholderFile.exists) {
        alert("Placeholder image not found at: " + placeholderFile.fsName);
        return;
    }

    // for (var i = 1; i <= app.project.numItems; i++) {
    //     if (app.project.item(i).name === "_Placeholder.png") {
    //         // alert("Placeholder image already exists in the project.");
    //         return app.project.item(i);
    //     }
    // };
    if (checkFileExistsInProject("_Placeholder.png")) {
        return checkFileExistsInProject("_Placeholder.png");
    }

    var placeholderImportOptions = new ImportOptions(placeholderFile);
    var placeholderFootage = app.project.importFile(placeholderImportOptions);
    placeholderFootage.parentFolder = headshotsFolder;
    // alert("Placeholder image imported to project.");
    return placeholderFootage;
};

// Ordinal number suffix function
// returns a string
// reference: https://stackoverflow.com/questions/13627308/add-st-nd-rd-th-suffix-to-a-number-in-javascript
function getOrdinalSuffix(n) {
    var s = ["th", "st", "nd", "rd"],
        v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}


// Updates data stats in the File Input tab
// when a dataObjArray is created from a TSV file
function updateDataStats(dataObjArray) {
    numDataObjs = dataObjArray.length;
    numReadyToRender = 0;
    numPlayers = 0;
    numCoaches = 0;

    for (var i = 0; i < dataObjArray.length; i++) {
        if (dataObjArray[i].status == "Ready") {
            numReadyToRender++;
        }
        if (dataObjArray[i].playerOrCoach === "Player") {
            numPlayers++;
        } else if (dataObjArray[i].playerOrCoach === "Coaching Staff") {
            numCoaches++;
        }
    }

    tabFileInputStats.text = "# of Rows: " + numDataObjs + "\r# Ready: " + numReadyToRender + "\r# of Players: " + numPlayers + "\r# of Coaches: " + numCoaches;
    tabFileInputStats.enabled = true; // Enable the stats text after updating it
}

// Checks if a folderItem exists in the project by name,
// returns the folderItem if it exists, otherwise returns null
function checkFolderExistsInProject(folderName) {
    for (var i = 1; i <= app.project.numItems; i++) {
        if (app.project.item(i).name === folderName && app.project.item(i) instanceof FolderItem) {
            return app.project.item(i);
        }
    }
    return null;
}

// Checks if a footageItem exists in the project by name,
// returns the footageItem if it exists, otherwise returns null
function checkFileExistsInProject(fileName) {
    for (var i = 1; i <= app.project.numItems; i++) {
        if (app.project.item(i).name === fileName && app.project.item(i) instanceof FootageItem) {
            return app.project.item(i);
        }
    }
    return null;
}

// Checks if a compItem exists in the project by name,
// returns the compItem if it exists, otherwise returns null
function checkCompExistsInProject(compName) {
    for (var i = 1; i <= app.project.numItems; i++) {
        if (app.project.item(i).name === compName && app.project.item(i) instanceof CompItem) {
            return app.project.item(i);
        }
    }
    return null;
}

function findPreCompByName(searchComp, preCompName) {
    for (var i = 1; i <= searchComp.numLayers; i++) {
        var layer = searchComp.layer(i);
        if (layer instanceof AVLayer && layer.source instanceof CompItem && layer.source.name === preCompName) {
            return layer.source;
        }
    }
    return null;
}


function renderComps() {
    if (compsToRenderArray.length === 0) {
        alert("No comps to render.");
        return;
    }
    app.beginUndoGroup("Add Comps to Render Queue");
    for (var i = 0; i < compsToRenderArray.length; i++) {
        var comp = compsToRenderArray[i];
        var renderQueueItem = app.project.renderQueue.items.add(comp);
        var outputModule = renderQueueItem.outputModule(1);
        outputModule.file = File(exportFolder.fsName + "/" + comp.name);
        outputModule.applyTemplate("High Quality with Alpha");

    }
    app.endUndoGroup();

    //app.project.renderQueue.render();
}


mainWindow.show();