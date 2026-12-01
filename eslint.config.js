import ts from 'typescript-eslint';
export default [...ts.configs.recommended,{ignores:['dist/**','node_modules/**','playwright-report/**','test-results/**']},{rules:{'@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_'}]}}];
